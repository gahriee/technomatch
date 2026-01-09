import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import ErrorMessage from '../../components/common/ErrorMessage';
import styles from './SignUp.module.scss';
import { apiRequest, storage } from '../../utils/apiRequests.jsx';
import { inputRestriction } from '../../utils/formUtils.jsx';

// Role and gender options for select elements
const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'professor', label: 'Professor' },
];

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

// Session management for signup flow
const signupSession = {
  getEmail: () => storage.get('signup_email'),
  setEmail: (email) => storage.set('signup_email', email),
  getProgress: () => storage.get('registration_progress'),
  setProgress: (stage) => storage.set('registration_progress', stage),
  clearSession: () => {
    storage.remove('signup_email');
    storage.remove('registration_progress');
  },
  hasValidSession: () => storage.has('signup_email')
};

const SignUpInformation = () => {
  // Form state
  const [role, setRole] = useState('');
  const [gender, setGender] = useState('');
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    university: '',
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Event handlers
  const handleRoleChange = (e) => {
    setRole(e.target.value);
    clearErrors('role');
  };

  const handleGenderChange = (e) => {
    setGender(e.target.value);
    clearErrors('gender');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    clearErrors(name);
  };

  const handleSignInClick = () => {
    signupSession.clearSession();
  };

  // Clear specific or all errors
  const clearErrors = (field) => {
    if (field) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    } else {
      setErrors({});
    }
    setGeneralError('');
  };

  // Submit information to server
  const submitInformation = async (information) => {
    return apiRequest('/api/signup/information', information);
  };

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    clearErrors();
    setLoading(true);

    // Check if session exists
    const email = signupSession.getEmail();
    if (!email) {
      setGeneralError('Session expired. Please start over.');
      setLoading(false);
      return;
    }

    // Validate required fields
    const newErrors = {};
    if (!role) newErrors.role = 'Please select a role';
    if (!gender) newErrors.gender = 'Please select a gender';
    if (!formData.firstname) newErrors.firstname = 'First name is required';
    if (!formData.lastname) newErrors.lastname = 'Last name is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setLoading(false);
      return;
    }

    try {
      // Send personal information to server using the utility
      await submitInformation({
        email,
        role,
        gender,
        firstname: formData.firstname,
        lastname: formData.lastname,
        university: formData.university,
      });
      
      // Update progress and navigate to next step
      signupSession.setProgress('information');
      navigate('/signup/verification');
    } catch (err) {
      // Handle validation errors
      if (err.type === 'validation') {
        setErrors(err.errors || {});
      } else {
        setGeneralError(err.message || 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.signupPage}>
      <div className={styles.container}>
        <div className={styles.signupCard}>
          <h2 className={styles.title}>Personal Information</h2>
          
          <ErrorMessage errors={errors} generalError={generalError} />
          
          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Role Selection */}
            <div className={styles.formGroup}>
              <Select
                id="role"
                value={role}
                onChange={handleRoleChange}
                placeholder="I am a"
                options={ROLE_OPTIONS}
                required
                hasError={!!errors.role}
                style={{ marginBottom: '1rem' }}
                inputStyle={{ 
                  height: '48px',
                  borderRadius: '8px'
                }}
                dropdownStyle={{
                  borderRadius: '0 0 8px 8px'
                }}
              />
            </div>

            {/* Gender Selection */}
            <div className={styles.formGroup}>
              <Select
                id="gender"
                value={gender}
                onChange={handleGenderChange}
                placeholder="Gender"
                options={GENDER_OPTIONS}
                required
                hasError={!!errors.gender}
                style={{ marginBottom: '1rem' }}
                inputStyle={{ 
                  height: '48px',
                  borderRadius: '8px'
                }}
                dropdownStyle={{
                  borderRadius: '0 0 8px 8px'
                }}
              />
            </div>

            {/* First Name Field */}
            <div className={styles.formGroup}>
              <Input
                type="text"
                id="firstname"
                name="firstname"
                value={formData.firstname}
                onChange={handleInputChange}
                onKeyPress={inputRestriction.alphaWithSpaces}
                placeholder="First Name"
                required
                hasError={!!errors.firstname}
                floatingLabel={true}
                style={{ marginBottom: '1rem' }}
              />
            </div>

            {/* Last Name Field */}
            <div className={styles.formGroup}>
              <Input
                type="text"
                id="lastname"
                name="lastname"
                value={formData.lastname}
                onChange={handleInputChange}
                onKeyPress={inputRestriction.alphaWithSpaces}
                placeholder="Last Name"
                required
                hasError={!!errors.lastname}
                floatingLabel={true}
                style={{ marginBottom: '1rem' }}
              />
            </div>

            {/* University Field (Optional) */}
            <div className={styles.formGroup}>
              <Input
                type="text"
                id="university"
                name="university"
                value={formData.university}
                onChange={handleInputChange}
                placeholder="University (Optional)"
                floatingLabel={true}
                style={{ marginBottom: '1rem' }}
              />
            </div>

            {/* Submit Button */}
            <div className={styles.submitButton}>
              <Button 
                type="submit" 
                variant="primary" 
                disabled={loading}
                fullWidth
                style={{
                  padding: "0.9rem 1.8rem",
                  borderRadius: "8px", 
                  fontWeight: "600",
                  fontSize: "1rem"
                }}
                hoverEffect="shine"
              >
                {loading ? (
                  <span className={styles.spinner}></span>
                ) : (
                  "Next"
                )}
              </Button>
            </div>
          </form>
          
          <div className={styles.divider}>
            <span>or</span>
          </div>
          
          <div className={styles.loginPrompt}>
            <p>Already have an account?</p>
            <Button 
              as={Link} 
              to="/login" 
              variant="outline"
              fullWidth
              onClick={handleSignInClick}
              style={{ padding: "0.9rem 1.8rem" }}
              hoverEffect="color"
            >
              Sign In
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUpInformation;