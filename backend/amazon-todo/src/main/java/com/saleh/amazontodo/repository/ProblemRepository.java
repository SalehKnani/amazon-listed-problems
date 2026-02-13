package com.saleh.amazontodo.repository;

import com.saleh.amazontodo.model.Problem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProblemRepository extends JpaRepository<Problem, Long> {

    Optional<Problem> findByTitleIgnoreCase(String title);

    List<Problem> findAllByOrderByCompletedAscPositionAsc();
}
