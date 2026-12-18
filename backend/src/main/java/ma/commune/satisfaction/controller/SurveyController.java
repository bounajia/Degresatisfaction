package ma.commune.satisfaction.controller;

import jakarta.validation.Valid;
import ma.commune.satisfaction.dto.SurveyDtos.BrowserStatusDto;
import ma.commune.satisfaction.dto.SurveyDtos.CategoryDto;
import ma.commune.satisfaction.dto.SurveyDtos.MySurveyDto;
import ma.commune.satisfaction.dto.SurveyDtos.SubmitSurveyRequest;
import ma.commune.satisfaction.service.SurveyService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SurveyController {

    private final SurveyService surveyService;

    public SurveyController(SurveyService surveyService) {
        this.surveyService = surveyService;
    }

    /** Liste des axes et éléments — publique. */
    @GetMapping("/public/categories")
    public List<CategoryDto> categories() {
        return surveyService.getCategories();
    }

    /** En-tête envoyé par le frontend : identifiant aléatoire propre à chaque navigateur. */
    private static final String BROWSER_HEADER = "X-Browser-Id";

    /** Envoi anonyme, sans compte — public, limité à un envoi par navigateur (sinon 409). */
    @PostMapping("/public/survey")
    public MySurveyDto submitAnonymous(@RequestHeader(value = BROWSER_HEADER, required = false) String browserId,
                                       @Valid @RequestBody SubmitSurveyRequest req) {
        return surveyService.submitAnonymous(browserId, req);
    }

    /** Ce navigateur a-t-il déjà répondu ? */
    @GetMapping("/public/survey/status")
    public BrowserStatusDto browserStatus(@RequestHeader(value = BROWSER_HEADER, required = false) String browserId) {
        return surveyService.browserStatus(browserId);
    }

    /** Questionnaire déjà rempli par le citoyen connecté (204 si aucun). */
    @GetMapping("/survey/me")
    public ResponseEntity<MySurveyDto> mySurvey(Authentication auth) {
        return surveyService.getMySurvey(auth.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    /** Citoyen connecté : sa réponse est liée à son compte et reste modifiable. */
    @PostMapping("/survey")
    public MySurveyDto submit(@Valid @RequestBody SubmitSurveyRequest req, Authentication auth) {
        return surveyService.submit(auth.getName(), req);
    }
}
