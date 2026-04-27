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
    edit: 'bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 shadow-purple-500/40',
    delete: 'bg-gradient-to-br from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 shadow-pink-500/40',
    view: 'bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 shadow-cyan-500/40',
    approve: 'bg-gradient-to-br from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 shadow-emerald-500/40',
    primary: 'bg-gradient-to-br from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 shadow-indigo-500/40',
    success: 'bg-gradient-to-br from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-green-500/40',
    warning: 'bg-gradient-to-br from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 shadow-orange-500/40',
    info: 'bg-gradient-to-br from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-blue-500/40',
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
                inline-flex items-center justify-center rounded-xl p-2.5 text-white
                transition-all duration-300 ease-out
                ${variantClass}
                shadow-lg hover:shadow-xl hover:-translate-y-1 hover:scale-105
                active:translate-y-0 active:scale-100
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100
                border border-white/20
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
