package ma.commune.satisfaction.repository;

import ma.commune.satisfaction.model.Item;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ItemRepository extends JpaRepository<Item, Long> {
}
