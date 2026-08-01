import defaultAvatarImg from '../assets/images/user-avatar.png';

export const USER_ROLES = {
    CUSTOMER: "customer",
    ORGANIZER: "organizer",
    ADMIN: "admin",
};

export const TICKET_STATUS = {
    ACTIVE: "active",
    CHECKED_IN: "checked_in",
    CANCELLED: "cancelled",
    TRANSFERRED: "transferred",
    LISTED: "listed",
};

export const EVENT_STATUS = {
    DRAFT: "draft",
    PENDING: "pending",
    PUBLISHED: "published",
    LOCKED: "locked",
    CANCELLED: "cancelled",
    COMPLETED: "completed",
    REMOVED: "removed",
};

export const ORGANIZATION_STATUS = {
    PENDING: "pending",
    APPROVED: "approved",
    REJECTED: "rejected",
    LOCKED: "locked",
};

export const DEFAULT_AVATAR = defaultAvatarImg;
export const DEFAULT_EVENT_BANNER = "/src/assets/images/default-banner.jpg";
export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
