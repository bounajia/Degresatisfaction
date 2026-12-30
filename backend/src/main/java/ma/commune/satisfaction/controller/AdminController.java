package ma.commune.satisfaction.controller;

import ma.commune.satisfaction.dto.StatisticsDtos.AccountDto;
import ma.commune.satisfaction.dto.StatisticsDtos.PageDto;
import ma.commune.satisfaction.dto.StatisticsDtos.ResponseDetailDto;
import ma.commune.satisfaction.dto.StatisticsDtos.ResponseSummaryDto;
import ma.commune.satisfaction.dto.StatisticsDtos.StatisticsDto;
import ma.commune.satisfaction.service.StatisticsService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

/** Réservé au rôle ADMIN (voir SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final StatisticsService statisticsService;

    public AdminController(StatisticsService statisticsService) {
        this.statisticsService = statisticsService;
    }

    @GetMapping("/statistics")
    public StatisticsDto statistics() {
        return statisticsService.getStatistics();
    }

    @GetMapping("/responses")
    public PageDto<ResponseSummaryDto> responses(@RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        return statisticsService.getResponses(page, size);
    }

    /** Détail d'un questionnaire : degré choisi pour chaque élément. */
    @GetMapping("/responses/{id}")
    public ResponseDetailDto responseDetail(@PathVariable Long id) {
        return statisticsService.getResponseDetail(id);
    }

    /** Comptes et leurs accès (dernière connexion, nombre de connexions, participation). */
    @GetMapping("/accounts")
    public List<AccountDto> accounts() {
        return statisticsService.getAccounts();
    }

    @GetMapping("/statistics/export")
    public ResponseEntity<byte[]> export() {
        byte[] body = statisticsService.exportCsv().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"statistiques-satisfaction.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(body);
    }
}
