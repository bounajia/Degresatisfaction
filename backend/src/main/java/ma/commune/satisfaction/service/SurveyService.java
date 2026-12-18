package ma.commune.satisfaction.service;

import ma.commune.satisfaction.dto.SurveyDtos.*;
import ma.commune.satisfaction.exception.ApiException;
import ma.commune.satisfaction.model.*;
import ma.commune.satisfaction.repository.AppUserRepository;
import ma.commune.satisfaction.repository.CategoryRepository;
import ma.commune.satisfaction.repository.ItemRepository;
import ma.commune.satisfaction.repository.SurveyResponseRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SurveyService {

    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;
    private final SurveyResponseRepository responseRepository;
    private final AppUserRepository userRepository;

    public SurveyService(CategoryRepository categoryRepository, ItemRepository itemRepository,
                         SurveyResponseRepository responseRepository, AppUserRepository userRepository) {
        this.categoryRepository = categoryRepository;
        this.itemRepository = itemRepository;
        this.responseRepository = responseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getCode(), c.getNameAr(), c.getNameFr(),
                        c.getItems().stream().map(i -> new ItemDto(i.getId(), i.getNameAr(), i.getNameFr())).toList()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Optional<MySurveyDto> getMySurvey(String username) {
        AppUser user = findUser(username);
        return responseRepository.findByUserId(user.getId())
                .map(r -> new MySurveyDto(r.getSubmittedAt(), r.getComment(),
                        r.getAnswers().stream().map(a -> new AnswerDto(a.getItem().getId(), a.getLevel())).toList()));
    }

    /** Réponse anonyme : aucun compte nécessaire, mais un seul envoi par navigateur. */
    @Transactional
    public MySurveyDto submitAnonymous(String browserId, SubmitSurveyRequest req) {
        String id = normalizeBrowserId(browserId);
        if (responseRepository.findByBrowserId(id).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_SUBMITTED");
        }
        SurveyResponse response = new SurveyResponse();
        response.setBrowserId(id);
        try {
            return fill(response, req);
        } catch (DataIntegrityViolationException e) {
            // deux envois simultanés depuis le même navigateur : la contrainte unique tranche
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_SUBMITTED");
        }
    }

    @Transactional(readOnly = true)
    public BrowserStatusDto browserStatus(String browserId) {
        return responseRepository.findByBrowserId(normalizeBrowserId(browserId))
                .map(r -> new BrowserStatusDto(true, r.getSubmittedAt()))
                .orElse(new BrowserStatusDto(false, null));
    }

    /** L'identifiant doit être un UUID généré par le navigateur. */
    private static String normalizeBrowserId(String browserId) {
        try {
            return UUID.fromString(browserId == null ? "" : browserId.trim()).toString();
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BROWSER_ID");
        }
    }

    /** Citoyen inscrit : enregistre (ou remplace) son questionnaire. */
    @Transactional
    public MySurveyDto submit(String username, SubmitSurveyRequest req) {
        AppUser user = findUser(username);
        SurveyResponse response = responseRepository.findByUserId(user.getId())
                .orElseGet(() -> new SurveyResponse(user));
        return fill(response, req);
    }

    private MySurveyDto fill(SurveyResponse response, SubmitSurveyRequest req) {
        // une seule réponse par élément (la dernière l'emporte)
        Map<Long, SatisfactionLevel> levels = new LinkedHashMap<>();
        req.answers().forEach(a -> levels.put(a.itemId(), a.level()));

        Map<Long, Item> items = itemRepository.findAllById(levels.keySet()).stream()
                .collect(Collectors.toMap(Item::getId, Function.identity()));
        if (items.size() != levels.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "UNKNOWN_ITEM");
        }

        response.getAnswers().clear();
        levels.forEach((itemId, level) -> response.getAnswers().add(new Answer(response, items.get(itemId), level)));
        String comment = req.comment() == null ? null : req.comment().trim();
        response.setComment(comment == null || comment.isEmpty() ? null : comment);
        response.setSubmittedAt(LocalDateTime.now());
        responseRepository.saveAndFlush(response);

        return new MySurveyDto(response.getSubmittedAt(), response.getComment(),
                levels.entrySet().stream().map(e -> new AnswerDto(e.getKey(), e.getValue())).toList());
    }

    private AppUser findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND"));
    }
}
