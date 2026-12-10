package com.tellycraft.modules;

import com.tellycraft.CpsCounter;
import com.tellycraft.TextModule;

public class CpsModule extends TextModule {
    public CpsModule() { super("CPS", 4, 20); }
    @Override protected String text() { return "CPS: " + CpsCounter.getLeft() + " | " + CpsCounter.getRight(); }
}
