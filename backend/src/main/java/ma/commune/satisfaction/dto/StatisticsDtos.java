package ma.commune.satisfaction.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.List;

public final class StatisticsDtos {

    private StatisticsDtos() {
    }

    /** Nombre de réponses par degré + taux de satisfaction (راضي) en %. */
    public record LevelCounts(long satisfied, long partiallySatisfied, long notSatisfied) {

        public static final LevelCounts EMPTY = new LevelCounts(0, 0, 0);

        @JsonProperty
        public long total() {
            return satisfied + partiallySatisfied + notSatisfied;
        }

        @JsonProperty
        public double satisfactionRate() {
            return percent(satisfied);
        }

        @JsonProperty
        public double partialRate() {
            return percent(partiallySatisfied);
        }

        @JsonProperty
        public double dissatisfactionRate() {
            return percent(notSatisfied);
        }

        private double percent(long value) {
            long total = total();
            return total == 0 ? 0 : Math.round(value * 1000.0 / total) / 10.0;
        }

        public LevelCounts plus(LevelCounts o) {
            return new LevelCounts(satisfied + o.satisfied,
                    partiallySatisfied + o.partiallySatisfied,
                    notSatisfied + o.notSatisfied);
        }
    }

    public record ItemStats(Long id, String nameAr, String nameFr, LevelCounts counts) {
    }

    public record CategoryStats(Long id, String code, String nameAr, String nameFr,
                                LevelCounts counts, List<ItemStats> items) {
    }

    /** totalResponses = anonymousResponses + registeredResponses ; totalAccounts = comptes citoyens. */
    public record StatisticsDto(long totalResponses, long anonymousResponses, long registeredResponses,
                                long totalAccounts, LevelCounts overall, List<CategoryStats> categories) {
    }

    /** fullName et username sont null pour une réponse anonyme. */
    public record ResponseSummaryDto(Long id, boolean anonymous, String fullName, String username,
                                     LocalDateTime submittedAt, String comment, LevelCounts counts) {
    }

    /** Un compte vu par l'admin : accès (dernière connexion, nombre) et participation. */
    public record AccountDto(Long id, String username, String fullName, String role,
                             LocalDateTime createdAt, LocalDateTime lastLoginAt, int loginCount,
                             LocalDateTime respondedAt) {
    }

    public record PageDto<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
    }

    /** Détail d'un questionnaire : le degré choisi pour chaque élément (les éléments non répondus sont absents). */
    public record ResponseDetailDto(Long id, boolean anonymous, String fullName, String username,
                                    LocalDateTime submittedAt, String comment,
                                    List<SurveyDtos.AnswerDto> answers) {
    }
}
