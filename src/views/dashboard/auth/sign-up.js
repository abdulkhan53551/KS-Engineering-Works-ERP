import React, { useState } from 'react';
import { Row, Col, Form, Button, Spinner, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AuthLayoutShell } from '../../auth/components/AuthBrandElements';
import { useForm } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { signupSchema } from '../../../validation/auth.validation';
import { useRegister } from '../../auth/hooks/api.hooks';

const SignUp = () => {
   const [submitted, setSubmitted] = useState(false);
   const { mutate: registerUser, isPending, error } = useRegister();

   const {
      register,
      handleSubmit,
      formState: { errors }
   } = useForm({
      resolver: joiResolver(signupSchema),
      mode: 'onBlur',
      reValidateMode: 'onChange'
   });

   const onSubmit = (data) => {
      const { confirmPassword, ...payload } = data;
      registerUser(payload, {
         onSuccess: () => {
            setSubmitted(true);
         }
      });
   };

   return (
      <AuthLayoutShell
         title={submitted ? undefined : 'Create Account'}
         subtitle={submitted ? undefined : 'Request access to the KS ERP workspace.'}
         maxWidth="460px"
         brandHref="/sign-in"
         visualPosition="left"
      >
                           {submitted ? (
                              <div className="text-center py-4">
                                 <div className="avatar avatar-80 bg-soft-success text-success rounded-circle mx-auto mb-4 d-flex align-items-center justify-content-center" style={{ width: '70px', height: '70px', fontSize: '32px' }}>
                                    ✓
                                 </div>
                                 <h3 className="mb-3 text-success">Registration Submitted!</h3>
                                 <p className="text-muted mb-4">
                                    Your account registration request has been submitted for Super Admin review.
                                    Once approved and assigned a role, you will be able to log in to the system.
                                 </p>
                                 <Link to="/sign-in" className="btn btn-primary">
                                    Return to Sign In
                                 </Link>
                              </div>
                           ) : (
                              <>
                                 {error?.response?.data?.message && (
                                    <Alert variant="danger" className="mb-3">
                                       {error.response.data.message}
                                    </Alert>
                                 )}

                                 <Form onSubmit={handleSubmit(onSubmit)}>
                                    <Row>
                                       <Col lg="6">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="text"
                                                placeholder="First Name"
                                                isInvalid={!!errors.firstName}
                                                {...register('firstName')}
                                             />
                                             <Form.Label htmlFor="firstName">
                                                First Name <span className="text-danger">*</span>
                                             </Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.firstName?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>

                                       <Col lg="6">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="text"
                                                placeholder="Last Name"
                                                isInvalid={!!errors.lastName}
                                                {...register('lastName')}
                                             />
                                             <Form.Label htmlFor="lastName">Last Name</Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.lastName?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>

                                       <Col lg="12">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="text"
                                                autoComplete="username"
                                                placeholder="Username"
                                                isInvalid={!!errors.userName}
                                                {...register('userName')}
                                             />
                                             <Form.Label htmlFor="userName">
                                                Username <span className="text-danger">*</span>
                                             </Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.userName?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>

                                       <Col lg="12">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="email"
                                                autoComplete="email"
                                                placeholder="Email"
                                                isInvalid={!!errors.email}
                                                {...register('email')}
                                             />
                                             <Form.Label htmlFor="email">
                                                Email <span className="text-danger">*</span>
                                             </Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.email?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>

                                       <Col lg="6">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="password"
                                                autoComplete="new-password"
                                                placeholder="Password"
                                                isInvalid={!!errors.password}
                                                {...register('password')}
                                             />
                                             <Form.Label htmlFor="password">
                                                Password <span className="text-danger">*</span>
                                             </Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.password?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>

                                       <Col lg="6">
                                          <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                             <Form.Control
                                                type="password"
                                                autoComplete="new-password"
                                                placeholder="Confirm Password"
                                                isInvalid={!!errors.confirmPassword}
                                                {...register('confirmPassword')}
                                             />
                                             <Form.Label htmlFor="confirmPassword">
                                                Confirm Password <span className="text-danger">*</span>
                                             </Form.Label>
                                             <Form.Control.Feedback type="invalid">
                                                {errors.confirmPassword?.message}
                                             </Form.Control.Feedback>
                                          </Form.Floating>
                                       </Col>
                                    </Row>

                                    <div className="d-flex justify-content-center mt-2">
                                       <Button type="submit" variant="primary" className="w-100 py-2" disabled={isPending}>
                                          {isPending ? (
                                             <>
                                                <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                                                Submitting...
                                             </>
                                          ) : (
                                             'Sign Up'
                                          )}
                                       </Button>
                                    </div>

                                    <p className="mt-3 text-center">
                                       Already have an account?{' '}
                                       <Link to="/sign-in" className="text-underline">
                                          Sign In
                                       </Link>
                                    </p>
                                 </Form>
                              </>
                           )}
      </AuthLayoutShell>
   );
};

export default SignUp;
