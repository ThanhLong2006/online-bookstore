package com.example.app.category.service;

import com.example.app.category.entity.Category;

import java.util.HashSet;
import java.util.Set;

public final class CategoryVisibility {
    private CategoryVisibility() {
    }

    public static boolean isPubliclyVisible(Category category) {
        Set<Long> visitedIds = new HashSet<>();
        Category current = category;
        while (current != null) {
            Long id = current.getId();
            if (id != null && !visitedIds.add(id)) {
                return false;
            }
            if (!Boolean.TRUE.equals(current.getActive())) {
                return false;
            }
            current = current.getParent();
        }
        return true;
    }
}
