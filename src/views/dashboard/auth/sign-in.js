import React from 'react'
import { Form, Button } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayoutShell } from '../../auth/components/AuthBrandElements'

const SignIn = () => {
   let history = useNavigate()
   return (
      <AuthLayoutShell
         title="Sign in to your account"
         subtitle="Enter your work credentials to continue."
         brandHref="/dashboard"
      >
         <Form>
            <Form.Group className="mb-3" controlId="email">
               <Form.Label style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#334155', marginBottom: '6px' }}>
                  Email address
               </Form.Label>
               <Form.Control
                  type="email"
                  autoComplete="username email"
                  placeholder="name@ksengineering.com"
                  className="ks-auth-input"
               />
            </Form.Group>

            <Form.Group className="mb-3" controlId="password">
               <div className="d-flex justify-content-between align-items-center" style={{ marginBottom: '6px' }}>
                  <Form.Label className="mb-0" style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#334155' }}>
                     Password
                  </Form.Label>
                  <Link to="/auth/recoverpw" className="text-decoration-none" style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                     Forgot password?
                  </Link>
               </div>
               <Form.Control
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="ks-auth-input"
               />
            </Form.Group>

            <Form.Check className="mb-4" id="customCheck1">
               <Form.Check.Input type="checkbox" />
               <Form.Check.Label style={{ fontSize: '0.835rem', color: '#475569' }}>
                  Keep me signed in
               </Form.Check.Label>
            </Form.Check>

            <Button
               onClick={() => history('/dashboard')}
               type="button"
               variant="primary"
               className="w-100 ks-auth-btn"
            >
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
