package com.example.app.common.util;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class SlugUtils {
    private static final Pattern NONLATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("[\\s]+");
    private static final Pattern EDGESDHASHES = Pattern.compile("(^-+|-+$)");
    private static final Pattern MULTIDASH = Pattern.compile("-{2,}");

    private SlugUtils() {}

    public static String toSlug(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String text = input.trim();
        text = text.replace('đ', 'd').replace('Đ', 'D');
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFD);
        String withoutAccents = normalized.replaceAll("\\p{M}", "");
        String nowhitespace = WHITESPACE.matcher(withoutAccents).replaceAll("-");
        String slug = NONLATIN.matcher(nowhitespace).replaceAll("");
        slug = MULTIDASH.matcher(slug).replaceAll("-");
        slug = EDGESDHASHES.matcher(slug).replaceAll("");
        return slug.toLowerCase(Locale.ENGLISH);
    }
}
