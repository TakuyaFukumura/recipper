'use client';

import {createContext, useContext, useEffect, useSyncExternalStore, useCallback, ReactNode, useMemo} from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getThemeSnapshot = (): Theme => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const getServerThemeSnapshot = (): Theme => 'light';

const subscribeToTheme = (onStoreChange: () => void) => {
    window.addEventListener('storage', onStoreChange);
    window.addEventListener('theme-change', onStoreChange);

    return () => {
        window.removeEventListener('storage', onStoreChange);
        window.removeEventListener('theme-change', onStoreChange);
    };
};

export function ThemeProvider({children}: Readonly<{ children: ReactNode }>) {
    const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);

    const toggleTheme = useCallback(() => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', newTheme);
        window.dispatchEvent(new Event('theme-change'));
    }, [theme]);

    const value = useMemo(() => ({theme, toggleTheme}), [theme, toggleTheme]);

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
