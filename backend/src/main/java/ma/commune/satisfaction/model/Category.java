package ma.commune.satisfaction.model;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

/** Un axe d'évaluation, ex. البنيات التحتية / Infrastructures de base */
@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false)
    private String nameAr;

    @Column(nullable = false)
    private String nameFr;

    private int displayOrder;

    @OneToMany(mappedBy = "category", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC")
    private List<Item> items = new ArrayList<>();

    public Category() {
    }

    public Category(String code, String nameAr, String nameFr, int displayOrder) {
        this.code = code;
        this.nameAr = nameAr;
        this.nameFr = nameFr;
        this.displayOrder = displayOrder;
    }

    public Item addItem(String nameAr, String nameFr) {
        Item item = new Item(nameAr, nameFr, items.size() + 1, this);
        items.add(item);
        return item;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getNameAr() { return nameAr; }
    public String getNameFr() { return nameFr; }
    public int getDisplayOrder() { return displayOrder; }
    public List<Item> getItems() { return items; }
}
