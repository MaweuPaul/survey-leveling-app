export const validateForm = (formData) => {
  const errors = {};

  // First Name validation
  if (!formData.firstName) {
    errors.firstName = ['First name is required'];
  } else if (formData.firstName.length < 2 || formData.firstName.length > 50) {
    errors.firstName = ['First name must be between 2 and 50 characters'];
  }

  // Last Name validation
  if (!formData.lastName) {
    errors.lastName = ['Last name is required'];
  } else if (formData.lastName.length < 2 || formData.lastName.length > 50) {
    errors.lastName = ['Last name must be between 2 and 50 characters'];
  }

  // Email validation
  if (!formData.email) {
    errors.email = ['Email is required'];
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.email = ['Invalid email format'];
  }

  // Password validation
  if (!formData.password) {
    errors.password = ['Password is required'];
  } else {
    const passwordErrors = [];
    if (formData.password.length < 6) {
      passwordErrors.push('Password must be at least 6 characters long');
    }
    if (!/\d/.test(formData.password)) {
      passwordErrors.push('Password must contain at least one number');
    }
    if (passwordErrors.length > 0) {
      errors.password = passwordErrors;
    }
  }

  // Confirm Password validation
  if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = ['Passwords do not match'];
  }

  // Company validation
  if (formData.company && formData.company.length > 100) {
    errors.company = ['Company name must not exceed 100 characters'];
  }

  return errors;
};
