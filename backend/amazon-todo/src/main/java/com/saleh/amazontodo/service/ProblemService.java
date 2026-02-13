package com.saleh.amazontodo.service;

import com.saleh.amazontodo.model.Problem;
import com.saleh.amazontodo.repository.ProblemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProblemService {

    private final ProblemRepository repo;

    public ProblemService(ProblemRepository repo) {
        this.repo = repo;
    }

    public List<Problem> list() {
        return repo.findAllByOrderByCompletedAscPositionAsc();
    }

    @Transactional
    public void toggle(Long id) {
        Problem p = repo.findById(id).orElseThrow();
        p.setCompleted(!p.isCompleted());

        long maxPos = repo.findAll().stream().mapToLong(Problem::getPosition).max().orElse(0);
        p.setPosition(maxPos + 1); // push to end

        repo.save(p);
    }

    @Transactional
    public ImportResult upsert(List<ScrapeService.Item> items) {
        long maxPos = repo.findAll().stream().mapToLong(Problem::getPosition).max().orElse(0);

        int inserted = 0, updated = 0;

        for (var it : items) {
            var existing = repo.findByTitleIgnoreCase(it.title());
            if (existing.isPresent()) {
                Problem p = existing.get();
                if (p.getUrl() == null || p.getUrl().isBlank()) p.setUrl(it.url());
                repo.save(p);
                updated++;
            } else {
                Problem p = new Problem();
                p.setTitle(it.title());
                p.setUrl(it.url());
                p.setCompleted(false);
                p.setPosition(++maxPos);
                repo.save(p);
                inserted++;
            }
        }

        return new ImportResult(items.size(), inserted, updated);
    }

    public record ImportResult(int found, int inserted, int updated) {}
}
