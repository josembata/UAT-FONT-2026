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
    primary: 'bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 shadow-purple-500/30',
    secondary: 'bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 shadow-cyan-500/30',
    success: 'bg-gradient-to-br from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 shadow-emerald-500/30',
};

export function CreateButton({ onClick, children, icon, variant = 'primary', disabled = false }: CreateButtonProps) {
    const variantClass = variantStyles[variant];

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`
                inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white
                transition-all duration-300 ease-out
                ${variantClass}
                shadow-lg hover:shadow-xl hover:-translate-y-1 hover:scale-105
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
                border border-white/20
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
                inline-flex items-center justify-center gap-2 rounded-xl bg-slate-600 px-4 py-2.5 text-sm font-semibold text-white
                transition-all duration-300 ease-out
                shadow-lg shadow-slate-500/30 hover:bg-slate-700 hover:shadow-xl hover:-translate-y-1 hover:scale-105
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
                border border-white/20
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
