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

    Optional<SurveyResponse> findByBrowserId(String browserId);

    @EntityGraph(attributePaths = {"user"})
    Page<SurveyResponse> findAllByOrderBySubmittedAtDesc(Pageable pageable);
}
