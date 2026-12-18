package ma.commune.satisfaction.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Un questionnaire rempli.
 * - user == null : réponse anonyme (citoyen sans compte)
 * - user != null : réponse d'un citoyen inscrit (une seule par compte, modifiable)
 * - browserId     : identifiant du navigateur d'une réponse anonyme (une seule par navigateur)
 */
@Entity
@Table(name = "survey_responses")
public class SurveyResponse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true, nullable = true)
    private AppUser user;

    @Column(length = 36, unique = true)
    private String browserId;

    @Column(length = 2000)
    private String comment;

    @Column(nullable = false)
    private LocalDateTime submittedAt = LocalDateTime.now();

    @OneToMany(mappedBy = "response", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Answer> answers = new ArrayList<>();

    public SurveyResponse() {
    }

    public SurveyResponse(AppUser user) {
        this.user = user;
    }

    public boolean isAnonymous() { return user == null; }

    public Long getId() { return id; }
    public AppUser getUser() { return user; }
    public String getBrowserId() { return browserId; }
    public void setBrowserId(String browserId) { this.browserId = browserId; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }
    public List<Answer> getAnswers() { return answers; }
}
