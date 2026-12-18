package ma.commune.satisfaction.repository;

import ma.commune.satisfaction.model.Answer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface AnswerRepository extends JpaRepository<Answer, Long> {

    /** Retourne des lignes [itemId, level, count] */
    @Query("select a.item.id, a.level, count(a) from Answer a group by a.item.id, a.level")
    List<Object[]> countByItemAndLevel();

    /** Retourne des lignes [responseId, level, count] */
    @Query("select a.response.id, a.level, count(a) from Answer a where a.response.id in :ids group by a.response.id, a.level")
    List<Object[]> countByResponseAndLevel(Collection<Long> ids);
}
