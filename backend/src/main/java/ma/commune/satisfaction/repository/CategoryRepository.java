package ma.commune.satisfaction.repository;

import ma.commune.satisfaction.model.Category;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    @EntityGraph(attributePaths = "items")
    List<Category> findAllByOrderByDisplayOrderAsc();
}
