package com.tellycraft;

import java.util.ArrayDeque;

public class CpsCounter {
    private static final ArrayDeque<Long> L = new ArrayDeque<Long>();
    private static final ArrayDeque<Long> R = new ArrayDeque<Long>();

    public static void left()  { L.add(System.currentTimeMillis()); }
    public static void right() { R.add(System.currentTimeMillis()); }
    public static int getLeft()  { return count(L); }
    public static int getRight() { return count(R); }

    private static int count(ArrayDeque<Long> q) {
        long now = System.currentTimeMillis();
        while (!q.isEmpty() && now - q.peekFirst() > 1000) q.pollFirst();
        return q.size();
    }
}
