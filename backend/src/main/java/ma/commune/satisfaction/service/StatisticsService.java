package ma.commune.satisfaction.service;

import ma.commune.satisfaction.dto.StatisticsDtos.*;
import ma.commune.satisfaction.model.Category;
import ma.commune.satisfaction.model.Item;
import ma.commune.satisfaction.model.Role;
import ma.commune.satisfaction.model.SatisfactionLevel;
import ma.commune.satisfaction.model.SurveyResponse;
import ma.commune.satisfaction.repository.AnswerRepository;
import ma.commune.satisfaction.repository.AppUserRepository;
import ma.commune.satisfaction.repository.CategoryRepository;
import ma.commune.satisfaction.repository.SurveyResponseRepository;
import ma.commune.satisfaction.dto.SurveyDtos.AnswerDto;
import ma.commune.satisfaction.exception.ApiException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class StatisticsService {

    private final CategoryRepository categoryRepository;
    private final AnswerRepository answerRepository;
    private final SurveyResponseRepository responseRepository;
    private final AppUserRepository userRepository;

    public StatisticsService(CategoryRepository categoryRepository, AnswerRepository answerRepository,
                             SurveyResponseRepository responseRepository, AppUserRepository userRepository) {
        this.categoryRepository = categoryRepository;
        this.answerRepository = answerRepository;
        this.responseRepository = responseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public StatisticsDto getStatistics() {
        Map<Long, LevelCounts> byItem = groupCounts(answerRepository.countByItemAndLevel());

        List<CategoryStats> categories = new ArrayList<>();
        LevelCounts overall = LevelCounts.EMPTY;
        for (Category c : categoryRepository.findAllByOrderByDisplayOrderAsc()) {
            LevelCounts categoryTotal = LevelCounts.EMPTY;
            List<ItemStats> items = new ArrayList<>();
            for (Item i : c.getItems()) {
                LevelCounts counts = byItem.getOrDefault(i.getId(), LevelCounts.EMPTY);
                items.add(new ItemStats(i.getId(), i.getNameAr(), i.getNameFr(), counts));
                categoryTotal = categoryTotal.plus(counts);
            }
            categories.add(new CategoryStats(c.getId(), c.getCode(), c.getNameAr(), c.getNameFr(), categoryTotal, items));
            overall = overall.plus(categoryTotal);
        }
        long total = responseRepository.count();
        long anonymous = responseRepository.countByUserIsNull();
        return new StatisticsDto(total, anonymous, total - anonymous,
                userRepository.countByRole(Role.USER), overall, categories);
    }

    @Transactional(readOnly = true)
    public PageDto<ResponseSummaryDto> getResponses(int page, int size) {
        Page<SurveyResponse> result = responseRepository.findAllByOrderBySubmittedAtDesc(
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
        List<Long> ids = result.getContent().stream().map(SurveyResponse::getId).toList();
        Map<Long, LevelCounts> byResponse = ids.isEmpty() ? Map.of()
                : groupCounts(answerRepository.countByResponseAndLevel(ids));

        List<ResponseSummaryDto> content = result.getContent().stream()
                .map(r -> new ResponseSummaryDto(r.getId(), r.isAnonymous(),
                        r.isAnonymous() ? null : r.getUser().getFullName(),
                        r.isAnonymous() ? null : r.getUser().getUsername(),
                        r.getSubmittedAt(), r.getComment(), byResponse.getOrDefault(r.getId(), LevelCounts.EMPTY)))
                .toList();
        return new PageDto<>(content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    /** Détail d'un questionnaire reçu. */
    @Transactional(readOnly = true)
    public ResponseDetailDto getResponseDetail(Long id) {
        SurveyResponse r = responseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RESPONSE_NOT_FOUND"));
        List<AnswerDto> answers = r.getAnswers().stream()
                .map(a -> new AnswerDto(a.getItem().getId(), a.getLevel()))
                .toList();
        return new ResponseDetailDto(r.getId(), r.isAnonymous(),
                r.isAnonymous() ? null : r.getUser().getFullName(),
                r.isAnonymous() ? null : r.getUser().getUsername(),
                r.getSubmittedAt(), r.getComment(), answers);
    }

    /** Tous les comptes, les derniers connectés en premier. */
    @Transactional(readOnly = true)
    public List<AccountDto> getAccounts() {
        Map<Long, java.time.LocalDateTime> responded = new HashMap<>();
        for (Object[] row : responseRepository.findUserSubmissionDates()) {
            responded.put((Long) row[0], (java.time.LocalDateTime) row[1]);
        }
        return userRepository.findAllByOrderByLastLoginAtDescCreatedAtDesc().stream()
                .map(u -> new AccountDto(u.getId(), u.getUsername(), u.getFullName(), u.getRole().name(),
                        u.getCreatedAt(), u.getLastLoginAt(), u.getLoginCount(), responded.get(u.getId())))
                .toList();
    }

    /** Export CSV (UTF-8 avec BOM pour qu'Excel affiche correctement l'arabe). */
    @Transactional(readOnly = true)
    public String exportCsv() {
        StatisticsDto stats = getStatistics();
        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append("Axe;المحور;Élément;العنصر;Satisfait / راضي;Moyennement satisfait / راض نسبيا;")
                .append("Non satisfait / غير راضي;Total;% Satisfait\n");
        for (CategoryStats c : stats.categories()) {
            for (ItemStats i : c.items()) {
                row(sb, c.nameFr(), c.nameAr(), i.nameFr(), i.nameAr(), i.counts());
            }
            row(sb, c.nameFr(), c.nameAr(), "TOTAL", "المجموع", c.counts());
        }
        row(sb, "TOTAL GÉNÉRAL", "المجموع العام", "", "", stats.overall());
        return sb.toString();
    }

    private static void row(StringBuilder sb, String a, String b, String c, String d, LevelCounts n) {
        sb.append(csv(a)).append(';').append(csv(b)).append(';').append(csv(c)).append(';').append(csv(d)).append(';')
                .append(n.satisfied()).append(';').append(n.partiallySatisfied()).append(';')
                .append(n.notSatisfied()).append(';').append(n.total()).append(';')
                .append(n.satisfactionRate()).append('\n');
    }

    private static String csv(String s) {
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    /** Transforme des lignes [id, level, count] en Map id -> LevelCounts. */
    private static Map<Long, LevelCounts> groupCounts(List<Object[]> rows) {
        Map<Long, long[]> acc = new HashMap<>();
        for (Object[] row : rows) {
            long[] arr = acc.computeIfAbsent((Long) row[0], k -> new long[3]);
            arr[((SatisfactionLevel) row[1]).ordinal()] += ((Number) row[2]).longValue();
        }
        Map<Long, LevelCounts> result = new HashMap<>();
        acc.forEach((id, a) -> result.put(id, new LevelCounts(
                a[SatisfactionLevel.SATISFIED.ordinal()],
                a[SatisfactionLevel.PARTIALLY_SATISFIED.ordinal()],
                a[SatisfactionLevel.NOT_SATISFIED.ordinal()])));
        return result;
    }
}
