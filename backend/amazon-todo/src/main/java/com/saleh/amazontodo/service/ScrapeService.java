package com.saleh.amazontodo.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

@Service
public class ScrapeService {

    private static final Pattern AMAZON_HEADER =
            Pattern.compile("^\\s*Amazon\\s*\\(\\s*\\d+\\s*\\)\\s*$", Pattern.CASE_INSENSITIVE);

    private static final Pattern ANY_COMPANY_HEADER =
            Pattern.compile(".+\\(\\s*\\d+\\s*\\)\\s*$");

    public List<Item> extractAmazon(String url) throws Exception {
        Document doc = Jsoup.connect(url)
                .userAgent("Mozilla/5.0")
                .timeout(20000)
                .get();

        Element header = findAmazonHeader(doc);
        if (header == null) return List.of();

        List<Item> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        // move forward after header and collect links until next company header
        for (Element cur = header.nextElementSibling(); cur != null; cur = cur.nextElementSibling()) {

            String txt = cur.text().trim();
            if (isCompanyHeader(cur) && ANY_COMPANY_HEADER.matcher(txt).matches()) break;

            Elements links = cur.select("a[href]");
            for (Element a : links) {
                String title = a.text().trim();
                String href = a.attr("href").trim();
                if (title.isEmpty()) continue;

                if (seen.add(title.toLowerCase())) {
                    out.add(new Item(title, href));
                }
            }
        }

        return out;
    }

    private Element findAmazonHeader(Document doc) {
        for (Element el : doc.select("h1,h2,h3,h4,div,span")) {
            if (AMAZON_HEADER.matcher(el.text().trim()).matches()) return el;
        }
        return null;
    }

    private boolean isCompanyHeader(Element el) {
        String t = el.tagName().toLowerCase();
        return t.equals("h1") || t.equals("h2") || t.equals("h3") || t.equals("h4");
    }

    public record Item(String title, String url) {}
}
