package ma.commune.satisfaction.config;

import ma.commune.satisfaction.model.AppUser;
import ma.commune.satisfaction.model.Category;
import ma.commune.satisfaction.model.Role;
import ma.commune.satisfaction.repository.AppUserRepository;
import ma.commune.satisfaction.repository.CategoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Crée le compte admin et les axes d'évaluation au premier démarrage. */
@Component
@Order(1)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final AppUserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;
    private final String adminUsername;
    private final String adminPassword;
    private final boolean mysql;

    public DataInitializer(AppUserRepository userRepository, CategoryRepository categoryRepository,
                           PasswordEncoder passwordEncoder, JdbcTemplate jdbc,
                           @Value("${app.admin.username}") String adminUsername,
                           @Value("${app.admin.password}") String adminPassword,
                           @Value("${spring.datasource.url}") String dbUrl) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbc = jdbc;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.mysql = dbUrl.startsWith("jdbc:mysql") || dbUrl.startsWith("jdbc:mariadb");
    }

    @Override
    @Transactional
    public void run(String... args) {
        // Corrections d'anciennes bases MySQL (syntaxe MySQL) : inutiles sur PostgreSQL / Neon
        if (mysql) {
            allowAnonymousResponses();
            widenUsernameColumn();
        }
        if (!userRepository.existsByUsername(adminUsername)) {
            renameOldAdminOrCreate();
        }
        if (categoryRepository.count() == 0) {
            seedCategories();
            log.info("Axes d'évaluation initialisés");
        }
    }

    /**
     * Ancien compte admin ("admin") -> on lui donne l'identifiant configuré (ex. admin@commune.ma)
     * en gardant son mot de passe ; sinon on crée le compte admin.
     */
    private void renameOldAdminOrCreate() {
        var old = userRepository.findByUsername("admin").filter(u -> u.getRole() == Role.ADMIN);
        if (old.isPresent()) {
            old.get().setUsername(adminUsername);
            userRepository.save(old.get());
            log.info("Compte administrateur renommé : admin -> {}", adminUsername);
        } else {
            userRepository.save(new AppUser(adminUsername, passwordEncoder.encode(adminPassword),
                    "Administrateur", Role.ADMIN));
            log.info("Compte administrateur créé : {}", adminUsername);
        }
    }

    /**
     * Les bases créées avant l'ajout des réponses anonymes ont user_id NOT NULL
     * (ddl-auto=update ne modifie pas une colonne existante) : on la rend facultative.
     */
    private void allowAnonymousResponses() {
        try {
            jdbc.execute("ALTER TABLE survey_responses MODIFY user_id BIGINT NULL");
        } catch (Exception e) {
            log.debug("Colonne user_id déjà facultative ou table absente : {}", e.getMessage());
        }
    }

    /** Les emails peuvent dépasser 50 caractères : on élargit la colonne des bases existantes. */
    private void widenUsernameColumn() {
        try {
            jdbc.execute("ALTER TABLE app_users MODIFY username VARCHAR(120) NOT NULL");
        } catch (Exception e) {
            log.debug("Colonne username non modifiée : {}", e.getMessage());
        }
    }

    private void seedCategories() {
        Category services = new Category("SERVICES", "الولوج إلى الخدمات الجماعية", "Accès aux services communaux", 1);
        services.addItem("الحالة المدنية", "État civil");
        services.addItem("تصحيح الإمضاء ومطابقة النسخ", "Légalisation de signature et copies conformes");
        services.addItem("رخص البناء والتعمير", "Autorisations de construction et d'urbanisme");
        services.addItem("الاستقبال والتوجيه", "Accueil et orientation");

        Category infra = new Category("INFRASTRUCTURE", "البنيات التحتية", "Infrastructures de base", 2);
        infra.addItem("الطرقات", "Routes");
        infra.addItem("الشوارع", "Rues");
        infra.addItem("المساحات الخضراء", "Espaces verts");
        infra.addItem("الإنارة العمومية", "Éclairage public");

        Category culture = new Category("CULTURE", "البنيات الثقافية", "Infrastructures culturelles", 3);
        culture.addItem("دور الشباب", "Maisons de jeunes");
        culture.addItem("المكتبات العمومية", "Bibliothèques publiques");
        culture.addItem("المراكز الثقافية", "Centres culturels");

        Category economy = new Category("ECONOMY", "البنيات الاقتصادية", "Infrastructures économiques", 4);
        economy.addItem("الأسواق الجماعية", "Marchés communaux");
        economy.addItem("مناطق الأنشطة الاقتصادية", "Zones d'activités économiques");
        economy.addItem("المحطة الطرقية", "Gare routière");

        Category social = new Category("SOCIAL", "البنيات الاجتماعية", "Infrastructures sociales", 5);
        social.addItem("المراكز الصحية", "Centres de santé");
        social.addItem("المؤسسات التعليمية", "Établissements scolaires");
        social.addItem("مراكز الرعاية الاجتماعية", "Centres de protection sociale");

        Category sport = new Category("SPORT", "البنيات الرياضية", "Infrastructures sportives", 6);
        sport.addItem("الملاعب الرياضية", "Stades");
        sport.addItem("ملاعب القرب", "Terrains de proximité");
        sport.addItem("القاعات المغطاة", "Salles couvertes");

        categoryRepository.save(services);
        categoryRepository.save(infra);
        categoryRepository.save(culture);
        categoryRepository.save(economy);
        categoryRepository.save(social);
        categoryRepository.save(sport);
    }
}
