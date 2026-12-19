import React, { useState } from 'react';
import { Form, Button, Spinner, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AuthLayoutShell } from '../../auth/components/AuthBrandElements';
import { useForm } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { forgotPasswordSchema } from '../../../validation/auth.validation';
import { useForgotPassword } from '../../auth/hooks/api.hooks';

const Recoverpw = () => {
   const [submitted, setSubmitted] = useState(false);
   const { mutate: requestReset, isPending, error } = useForgotPassword();

   const {
      register,
      handleSubmit,
      formState: { errors }
   } = useForm({
      resolver: joiResolver(forgotPasswordSchema),
      mode: 'onBlur',
      reValidateMode: 'onChange'
   });

   const onSubmit = (data) => {
      requestReset(data, {
         onSuccess: () => {
            setSubmitted(true);
         }
      });
   };

   return (
      <AuthLayoutShell
         title={submitted ? undefined : 'Reset Password'}
         subtitle={submitted ? undefined : 'Enter your registered email to request a password reset.'}
         brandHref="/sign-in"
         visualPosition="left"
      >
         {submitted ? (
                              <div className="text-center py-4">
                                 <div className="avatar avatar-80 bg-soft-primary text-primary rounded-circle mx-auto mb-4 d-flex align-items-center justify-content-center" style={{ width: '70px', height: '70px', fontSize: '32px' }}>
                                    ✉
                                 </div>
                                 <h3 className="mb-3">Request Submitted</h3>
                                 <p className="text-muted mb-4">
                                    Your password reset request has been logged and sent to the Super Admin for approval.
                                    Once approved, you will be issued your reset link to create a new password.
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
                                    <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-3">
                                       <Form.Control
                                          type="email"
                                          placeholder="Email"
                                          isInvalid={!!errors.email}
                                          {...register('email')}
                                       />
                                       <Form.Label htmlFor="email">
                                          Email Address <span className="text-danger">*</span>
                                       </Form.Label>
                                       <Form.Control.Feedback type="invalid">
                                          {errors.email?.message}
                                       </Form.Control.Feedback>
                                    </Form.Floating>

                                    <Button type="submit" variant="primary" className="w-100 mt-3 py-2" disabled={isPending}>
                                       {isPending ? (
                                          <>
                                             <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                                             Submitting...
                                          </>
                                       ) : (
                                          'Request Password Reset'
                                       )}
                                    </Button>

                                    <p className="mt-3 text-center">
                                       Remember your password?{' '}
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

export default Recoverpw;
