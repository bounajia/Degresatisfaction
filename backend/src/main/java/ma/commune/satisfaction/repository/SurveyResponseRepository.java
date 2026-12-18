package ma.commune.satisfaction.repository;

import ma.commune.satisfaction.model.SurveyResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SurveyResponseRepository extends JpaRepository<SurveyResponse, Long> {

    @EntityGraph(attributePaths = {"answers", "answers.item"})
    Optional<SurveyResponse> findByUserId(Long userId);

    long countByUserIsNull();

    /** Lignes [userId, submittedAt] des réponses liées à un compte. */
    @org.springframework.data.jpa.repository.Query(
            "select r.user.id, r.submittedAt from SurveyResponse r where r.user is not null")
    java.util.List<Object[]> findUserSubmissionDates();

    Optional<SurveyResponse> findByBrowserId(String browserId);

    @EntityGraph(attributePaths = {"user"})
    Page<SurveyResponse> findAllByOrderBySubmittedAtDesc(Pageable pageable);
}
