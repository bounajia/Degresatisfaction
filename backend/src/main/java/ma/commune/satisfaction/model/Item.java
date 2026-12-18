package ma.commune.satisfaction.model;

import jakarta.persistence.*;

/** Un élément évalué dans un axe, ex. الطرقات / Routes */
@Entity
@Table(name = "items")
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nameAr;

    @Column(nullable = false)
    private String nameFr;

    private int displayOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    public Item() {
    }

    public Item(String nameAr, String nameFr, int displayOrder, Category category) {
        this.nameAr = nameAr;
        this.nameFr = nameFr;
        this.displayOrder = displayOrder;
        this.category = category;
    }

    public Long getId() { return id; }
    public String getNameAr() { return nameAr; }
    public String getNameFr() { return nameFr; }
    public int getDisplayOrder() { return displayOrder; }
    public Category getCategory() { return category; }
}
