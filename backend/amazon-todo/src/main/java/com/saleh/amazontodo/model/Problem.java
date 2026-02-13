package com.saleh.amazontodo.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Problem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 300)
    private String title;

    @Column(length = 1000)
    private String url;

    private boolean completed = false;

    private long position;
}
