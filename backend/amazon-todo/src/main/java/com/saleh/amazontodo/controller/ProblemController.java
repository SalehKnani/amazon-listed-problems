package com.saleh.amazontodo.controller;

import com.saleh.amazontodo.model.Problem;
import com.saleh.amazontodo.service.ProblemService;
import com.saleh.amazontodo.service.ScrapeService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class ProblemController {

    private final ProblemService problemService;
    private final ScrapeService scrapeService;

    public ProblemController(ProblemService problemService, ScrapeService scrapeService) {
        this.problemService = problemService;
        this.scrapeService = scrapeService;
    }

    @GetMapping("/problems")
    public List<Problem> list() {
        return problemService.list();
    }

    @PostMapping("/problems/{id}/toggle")
    public void toggle(@PathVariable Long id) {
        problemService.toggle(id);
    }

    public record ImportReq(String url) {}

    @PostMapping("/import")
    public ProblemService.ImportResult importAmazon(@RequestBody ImportReq req) throws Exception {
        var items = scrapeService.extractAmazon(req.url());
        return problemService.upsert(items);
    }
}
