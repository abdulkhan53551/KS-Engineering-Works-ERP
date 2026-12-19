import React, { useEffect, useState } from 'react'
import { Form, Button, Spinner } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FaEye, FaEyeSlash } from 'react-icons/fa'

import { useLogin } from './hooks/api.hooks'
import { useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { joiResolver } from "@hookform/resolvers/joi";
import { signinSchema } from '../../validation/auth.validation'
import { AuthLayoutShell } from './components/AuthBrandElements';

const SignIn = () => {
   const navigate = useNavigate();
   const location = useLocation();
   const [showPassword, setShowPassword] = useState(false);
   const { isAuthenticated, user, isInitializing } = useSelector((state) => state.authReducer);

   // Redirect authenticated users to intended destination or dashboard only once profile is loaded
   useEffect(() => {
      if (!isInitializing && isAuthenticated && user) {
         const from = location.state?.from?.pathname || "/dashboard";
         navigate(from, { replace: true });
      }
   }, [isAuthenticated, user, isInitializing, navigate, location]);

   const { mutate: loginApi, isPending } = useLogin();
   const { register, handleSubmit, formState: { errors } } = useForm({
      resolver: joiResolver(signinSchema),
      mode: "onBlur",
      reValidateMode: "onChange",
   });

   // Just to wake up the server instance if it's in sleep mode (for Render free tier)
   useEffect(() => {
      const wakeUpServer = async () => {
         try {
            const baseUrl = (process.env.REACT_APP_API_BASE_URL || "").replace(/\/$/, "");
            await fetch(`${baseUrl}/health`, {
               method: "GET",
               cache: "no-store",
            });
         } catch (err) {
            console.log("Wake-up request failed:", err);
         }
      };

      wakeUpServer();
   }, []);

   const onSubmit = (data) => {
      loginApi(data);
   };

   return (
      <AuthLayoutShell
         title="Sign in to your account"
         subtitle="Enter your work credentials to continue."
         brandHref="/dashboard"
      >
         <Form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Form.Group className="mb-3" controlId="email">
               <Form.Label style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#334155', marginBottom: '6px' }}>
                  Email address <span className="text-danger">*</span>
               </Form.Label>
               <Form.Control
                  type="email"
                  autoComplete="username email"
                  placeholder="name@ksengineering.com"
                  isInvalid={!!errors.email}
                  className="ks-auth-input"
                  style={{ borderColor: errors.email ? undefined : '#cbd5e1' }}
                  {...register("email")}
               />
               <Form.Control.Feedback type="invalid">{errors.email?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="password">
               <div className="d-flex justify-content-between align-items-center" style={{ marginBottom: '6px' }}>
                  <Form.Label className="mb-0" style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#334155' }}>
                     Password <span className="text-danger">*</span>
                  </Form.Label>
                  <Link
                     to="/auth/recoverpw"
                     className="text-decoration-none"
                     style={{ fontSize: '0.8rem', fontWeight: 500 }}
                  >
                     Forgot password?
                  </Link>
               </div>
               <div className="position-relative">
                  <Form.Control
                     type={showPassword ? "text" : "password"}
                     autoComplete="current-password"
                     placeholder="Enter your password"
                     isInvalid={!!errors.password}
                     className="ks-auth-input"
                     style={{
                        paddingRight: '40px',
                        backgroundImage: 'none',
                        borderColor: errors.password ? undefined : '#cbd5e1'
                     }}
                     {...register("password")}
                  />
                  <button
                     type="button"
                     onClick={() => setShowPassword((prev) => !prev)}
                     aria-label={showPassword ? 'Hide password' : 'Show password'}
                     tabIndex={-1}
                     className="btn btn-link p-0 position-absolute text-muted d-flex align-items-center justify-content-center"
                     style={{ right: '12px', top: '21px', transform: 'translateY(-50%)', border: 'none', background: 'transparent' }}
                  >
                     {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                  </button>
                  <Form.Control.Feedback type="invalid">{errors.password?.message}</Form.Control.Feedback>
               </div>
            </Form.Group>

            <Form.Check className="mb-4" id="customCheck1">
               <Form.Check.Input type="checkbox" />
               <Form.Check.Label style={{ fontSize: '0.835rem', color: '#475569' }}>
                  Keep me signed in
               </Form.Check.Label>
            </Form.Check>

            <Button
               type="submit"
               variant="primary"
               className="w-100 ks-auth-btn"
               disabled={isPending}
            >
               {isPending && (
                  <Spinner
                     as="span"
                     animation="border"
                     size="sm"
                     role="status"
                     aria-hidden="true"
                     className="me-2"
                  />
               )}
               Sign In
            </Button>

            <p className="mt-4 mb-0 text-center" style={{ fontSize: '0.84rem', color: '#64748b' }}>
               Need an account?{' '}
               <Link to="/auth/sign-up" className="text-decoration-none fw-medium">
                  Request access
               </Link>
            </p>
         </Form>
      </AuthLayoutShell>
   )
}

export default SignIn
