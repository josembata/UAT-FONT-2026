import type { ReactNode } from 'react';
import { IoAdd } from 'react-icons/io5';

interface CreateButtonProps {
    onClick: () => void;
    children: ReactNode;
    icon?: ReactNode;
    variant?: 'primary' | 'secondary' | 'success';
    disabled?: boolean;
}

const variantStyles = {
    primary: 'bg-[linear-gradient(135deg,#dfc07d,#c9a961)] text-[var(--color-ink-950)] hover:brightness-105 shadow-[0_4px_12px_rgba(201,169,97,0.24)]',
    secondary: 'bg-[linear-gradient(135deg,var(--color-ink-950),#0f6b82)] text-white hover:brightness-105 shadow-[0_8px_18px_rgba(8,20,37,0.14)]',
    success: 'bg-[linear-gradient(135deg,#0a6e5f,#13a37f)] text-white hover:brightness-105 shadow-[0_8px_18px_rgba(10,110,95,0.14)]',
};

export function CreateButton({ onClick, children, icon, variant = 'primary', disabled = false }: CreateButtonProps) {
    const variantClass = variantStyles[variant];

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`
                inline-flex items-center justify-center gap-2 rounded-[6px] px-4 py-2.5 text-sm font-semibold
                transition-all duration-300 ease-out
                ${variantClass}
                border border-[rgba(10,50,79,0.08)] hover:-translate-y-0.5
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
            `}
        >
            {icon || <IoAdd className="h-5 w-5" />}
            <span>{children}</span>
        </button>
    );
}

interface RefreshButtonProps {
    onClick: () => void;
    loading?: boolean;
    disabled?: boolean;
}

export function RefreshButton({ onClick, loading = false, disabled = false }: RefreshButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled || loading}
            className="
                inline-flex items-center justify-center gap-2 rounded-[6px] border border-[rgba(10,50,79,0.08)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-900)]
                transition-all duration-300 ease-out
                shadow-[0_8px_18px_rgba(12,26,46,0.08)] hover:-translate-y-0.5 hover:bg-[rgba(244,248,251,1)]
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
            "
        >
            <svg
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
            </svg>
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
    );
}
