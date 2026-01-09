import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import { apiRequest } from "../../utils/apiRequests";
import { FaEnvelope } from "react-icons/fa";
import styles from "./Login.module.scss";

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState({ email: "", password: "", general: "" });
    const [loading, setLoading] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    
    const { login: authLogin } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => setIsVisible(true), 100);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        localStorage.removeItem("signup_email");
        localStorage.removeItem("registration_status");
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (loading) return;
        
        if (!email.trim() || !password.trim()) {
            setError({ email: "", password: "", general: "Please fill in all fields" });
            return;
        }
        
        setError({ email: "", password: "", general: "" });
        setLoading(true);

        try {
            const response = await apiRequest("/api/login", { email, password }, 'post', {
                timeout: 10000,
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });
            
            if (response?.status === 'error') {
                throw new Error(response.message || 'Login failed');
            }
            
            const payload = response?.data || response;
            const { token, role, user_id, name } = payload || {};
            if (!token || !role) throw new Error("Invalid server response. Please contact support.");
            authLogin(token, name, role, user_id);
            navigate(`/dashboard`);
        } catch (err) {
            let errorMessage = "Something went wrong.";
            
            if (err.type === 'validation') {
                errorMessage = err.message;
                setError({ email: err.errors?.email || "", password: err.errors?.password || "", general: "" });
            } else if (err.type === 'auth') {
                errorMessage = "Invalid email or password";
            } else if (err.type === 'badRequest') {
                errorMessage = err.message;
            } else if (err.type === 'general') {
                errorMessage = err.message;
            } else {
                if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
                    errorMessage = "Request timed out. Please check your connection.";
                } else if (err.code === 'NETWORK_ERROR') {
                    errorMessage = "Network error. Please check your connection.";
                } else {
                    errorMessage = err.message || "Something went wrong.";
                }
            }
            
            setError((prev) => ({ ...prev, general: errorMessage }));
        } finally {
            setLoading(false);
        }
    };

    const handleEmailChange = (e) => {
        setEmail(e.target.value.replace(/\s/g, ""));
        setError({ ...error, email: "", general: "" });
    };

    const handlePasswordChange = (e) => {
        setPassword(e.target.value.replace(/\s/g, ""));
        setError({ ...error, password: "", general: "" });
    };

    return (
        <div className={styles.loginPage}>
            <div className={`${styles.container} ${isVisible ? styles.visible : ''}`}>
                <div className={styles.loginCard}>
                    <h2 className={styles.title}>Welcome!</h2>
                    {error.general && (
                        <div className={styles.errorAlert}>
                            <span className={styles.errorIcon}>!</span>
                            <p>{error.general}</p>
                        </div>
                    )}
                    <form 
                        onSubmit={handleSubmit} 
                        className={styles.form} 
                        noValidate
                        onInvalid={(e) => {
                            e.preventDefault();
                        }}
                    >
                        <div className={styles.formGroup}>
                            <label htmlFor="email">Email Address</label>
                            <Input type="email" id="email" value={email} onChange={handleEmailChange} placeholder="Enter your email" icon={<FaEnvelope />} required preventSpaces autoComplete="email" errorMessage={error.email} floatingLabel={false} size={'lg'} />
                        </div>
                        <div className={styles.formGroup}>
                            <div className={styles.labelFlex}>
                                <label htmlFor="password">Password</label>
                                {/* <Link to="/forgot-password" className={styles.forgotPassword}>Forgot Password?</Link> */}
                            </div>
                            <Input type="password" id="password" value={password} onChange={handlePasswordChange} placeholder="Enter your password" isPassword={true} required preventSpaces autoComplete="current-password" errorMessage={error.password} floatingLabel={false} size={'lg'} />
                        </div>
                        <div className={styles.submitButton}>
                            <Button 
                                type="submit" 
                                variant="primary" 
                                disabled={loading} 
                                fullWidth 
                                style={{ padding: "0.9rem 1.8rem", borderRadius: "8px", fontWeight: "600", fontSize: "1rem", textTransform: "uppercase", letterSpacing: "0.03em", boxShadow: "0 8px 15px rgba(229, 62, 62, 0.25)" }} 
                                hoverEffect="shine"
                            >
                                {loading ? <span className={styles.spinner}></span> : "Sign In"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
