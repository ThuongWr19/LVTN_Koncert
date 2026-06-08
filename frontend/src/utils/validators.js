export const isValidEmail = (email) => /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/.test(email);
export const isStrongPassword = (password) => /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>_\\-]).{7,}$/.test(password);
export const isValidPhone = (phone) => /^(0|\+84)[3-9][0-9]{8}$/.test(phone);
export const doPasswordsMatch = (password, confirmPassword) => password === confirmPassword;
