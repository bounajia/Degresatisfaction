package ma.commune.satisfaction.config;

import ma.commune.satisfaction.model.*;
import ma.commune.satisfaction.repository.AppUserRepository;
import ma.commune.satisfaction.repository.CategoryRepository;
import ma.commune.satisfaction.repository.SurveyResponseRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Données de test : 5 comptes citoyens (avec réponses) + 60 réponses anonymes,
 * réparties sur les 30 derniers jours.
 * Créées seulement si aucune réponse n'existe et si app.demo-data=true.
 * Mettez app.demo-data=false en production.
 */
@Component
@Order(2)
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    public static final String DEMO_PASSWORD = "test1234";

    private static final String[][] DEMO_CITIZENS = {
            {"citoyen1@test.ma", "محمد العلوي"},
            {"citoyen2@test.ma", "فاطمة الزهراء بناني"},
            {"citoyen3@test.ma", "Youssef El Amrani"},
            {"citoyen4@test.ma", "خديجة الإدريسي"},
            {"citoyen5@test.ma", "Karim Tazi"},
    };

    /** Probabilité [satisfait, moyennement] par axe : donne des résultats variés et réalistes. */
    private static final Map<String, double[]> PROFILE = Map.of(
            "SERVICES", new double[]{0.55, 0.30},
            "INFRASTRUCTURE", new double[]{0.30, 0.30},
            "CULTURE", new double[]{0.45, 0.35},
            "ECONOMY", new double[]{0.35, 0.40},
            "SOCIAL", new double[]{0.40, 0.30},
            "SPORT", new double[]{0.60, 0.25});

    private static final String[] COMMENTS = {
            "يجب إصلاح الطرقات في الحي",
            "الاستقبال في مكتب الحالة المدنية جيد",
            "نحتاج إلى مساحات خضراء أكثر",
            "Il faudrait améliorer l'éclairage public le soir.",
            "Merci pour les nouveaux terrains de proximité.",
            "Les délais pour les autorisations sont trop longs.",
            null, null, null, null, null, null,
    };

    private final AppUserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final SurveyResponseRepository responseRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataInitializer(AppUserRepository userRepository, CategoryRepository categoryRepository,
                               SurveyResponseRepository responseRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.responseRepository = responseRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.existsByUsername(DEMO_CITIZENS[0][0])) {
            return; // données de test déjà ajoutées (les vraies réponses sont gardées)
        }
        Random random = new Random(2026); // graine fixe : mêmes données à chaque fois
        List<Category> categories = categoryRepository.findAllByOrderByDisplayOrderAsc();

        for (String[] c : DEMO_CITIZENS) {
            AppUser user = userRepository.findByUsername(c[0]).orElseGet(() -> userRepository.save(
                    new AppUser(c[0], passwordEncoder.encode(DEMO_PASSWORD), c[1], Role.USER)));
            responseRepository.save(randomResponse(new SurveyResponse(user), categories, random));
        }
        for (int i = 0; i < 60; i++) {
            responseRepository.save(randomResponse(new SurveyResponse(), categories, random));
        }
        log.info("Données de test créées : {} comptes citoyens (mot de passe {}) + 60 réponses anonymes",
                DEMO_CITIZENS.length, DEMO_PASSWORD);
    }

    private SurveyResponse randomResponse(SurveyResponse r, List<Category> categories, Random random) {
        for (Category c : categories) {
            double[] p = PROFILE.getOrDefault(c.getCode(), new double[]{0.4, 0.3});
            for (Item item : c.getItems()) {
                double x = random.nextDouble();
                SatisfactionLevel level = x < p[0] ? SatisfactionLevel.SATISFIED
                        : x < p[0] + p[1] ? SatisfactionLevel.PARTIALLY_SATISFIED
                        : SatisfactionLevel.NOT_SATISFIED;
                r.getAnswers().add(new Answer(r, item, level));
            }
        }
        r.setComment(COMMENTS[random.nextInt(COMMENTS.length)]);
        r.setSubmittedAt(LocalDateTime.now().minusDays(random.nextInt(30)).minusMinutes(random.nextInt(600)));
        return r;
    }
}
