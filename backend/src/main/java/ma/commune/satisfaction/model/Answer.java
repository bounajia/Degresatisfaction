package ma.commune.satisfaction.model;

import jakarta.persistence.*;

@Entity
@Table(name = "answers")
public class Answer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "response_id")
    private SurveyResponse response;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id")
    private Item item;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private SatisfactionLevel level;

    public Answer() {
    }

    public Answer(SurveyResponse response, Item item, SatisfactionLevel level) {
        this.response = response;
        this.item = item;
        this.level = level;
    }

    public Long getId() { return id; }
    public SurveyResponse getResponse() { return response; }
    public Item getItem() { return item; }
    public SatisfactionLevel getLevel() { return level; }
}
