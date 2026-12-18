package ma.commune.satisfaction.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import ma.commune.satisfaction.model.SatisfactionLevel;

import java.time.LocalDateTime;
import java.util.List;

public final class SurveyDtos {

    private SurveyDtos() {
    }

    public record ItemDto(Long id, String nameAr, String nameFr) {
    }

    public record CategoryDto(Long id, String code, String nameAr, String nameFr, List<ItemDto> items) {
    }

    public record AnswerDto(@NotNull Long itemId, @NotNull SatisfactionLevel level) {
    }

    public record SubmitSurveyRequest(
            @NotEmpty @Valid List<AnswerDto> answers,
            @Size(max = 2000) String comment) {
    }

    /** Ce navigateur a-t-il déjà envoyé une réponse anonyme ? */
    public record BrowserStatusDto(boolean submitted, LocalDateTime submittedAt) {
    }

    public record MySurveyDto(LocalDateTime submittedAt, String comment, List<AnswerDto> answers) {
    }
}
