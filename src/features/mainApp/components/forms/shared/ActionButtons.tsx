import type { ReactNode } from 'react';
import { HiOutlinePencilSquare } from 'react-icons/hi2';
import { RiDeleteBin5Line } from 'react-icons/ri';
import { FaEye, FaCheck, FaStar } from 'react-icons/fa';
import { IoSparkles } from 'react-icons/io5';

interface ActionButtonProps {
    onClick: () => void;
    title: string;
    icon?: ReactNode;
    variant?: 'edit' | 'delete' | 'view' | 'approve' | 'primary' | 'success' | 'warning' | 'info';
    disabled?: boolean;
}

const variantStyles = {
    edit: 'bg-[linear-gradient(135deg,#0d3b66,#1f7a8c)] shadow-[0_18px_28px_rgba(13,59,102,0.26)]',
    delete: 'bg-[linear-gradient(135deg,#8f2d56,#c73e1d)] shadow-[0_18px_28px_rgba(143,45,86,0.24)]',
    view: 'bg-[linear-gradient(135deg,#0f6b82,#1b9aaa)] shadow-[0_18px_28px_rgba(15,107,130,0.24)]',
    approve: 'bg-[linear-gradient(135deg,#0a6e5f,#13a37f)] shadow-[0_18px_28px_rgba(10,110,95,0.24)]',
    primary: 'bg-[linear-gradient(135deg,var(--color-ink-950),#0f6b82)] shadow-[0_18px_28px_rgba(8,20,37,0.26)]',
    success: 'bg-[linear-gradient(135deg,#0a6e5f,#13a37f)] shadow-[0_18px_28px_rgba(10,110,95,0.24)]',
    warning: 'bg-[linear-gradient(135deg,#b7791f,#d69e2e)] shadow-[0_18px_28px_rgba(183,121,31,0.24)]',
    info: 'bg-[linear-gradient(135deg,#1a365d,#2563eb)] shadow-[0_18px_28px_rgba(26,54,93,0.24)]',
};

const defaultIcons = {
    edit: <HiOutlinePencilSquare className="h-4 w-4" />,
    delete: <RiDeleteBin5Line className="h-4 w-4" />,
    view: <FaEye className="h-4 w-4" />,
    approve: <FaCheck className="h-4 w-4" />,
    primary: <IoSparkles className="h-4 w-4" />,
    success: <FaCheck className="h-4 w-4" />,
    warning: <FaStar className="h-4 w-4" />,
    info: <FaEye className="h-4 w-4" />,
};

export function ActionButton({ onClick, title, icon, variant = 'primary', disabled = false }: ActionButtonProps) {
    const variantClass = variantStyles[variant];
    const defaultIcon = defaultIcons[variant];

    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            disabled={disabled}
            className={`
                inline-flex items-center justify-center rounded-2xl border border-white/10 p-2.5 text-white
                transition-all duration-300 ease-out
                ${variantClass}
                hover:-translate-y-1 hover:brightness-110
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
            `}
        >
            {icon || defaultIcon}
        </button>
    );
}

interface ActionButtonGroupProps {
    children: ReactNode;
}

export function ActionButtonGroup({ children }: ActionButtonGroupProps) {
    return (
        <div className="flex items-center gap-2 flex-nowrap">
            {children}
        </div>
    );
}

// Pre-configured action buttons for common use cases
export const EditButton = (props: Omit<ActionButtonProps, 'variant'>) => (
    <ActionButton {...props} variant="edit" title={props.title || 'Edit'} />
);

export const DeleteButton = (props: Omit<ActionButtonProps, 'variant'>) => (
    <ActionButton {...props} variant="delete" title={props.title || 'Delete'} />
);

export const ViewButton = (props: Omit<ActionButtonProps, 'variant'>) => (
    <ActionButton {...props} variant="view" title={props.title || 'View'} />
);

export const ApproveButton = (props: Omit<ActionButtonProps, 'variant'>) => (
    <ActionButton {...props} variant="approve" title={props.title || 'Approve'} />
);
