import React from 'react'
import { Image, Form, Button } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { AuthLayoutShell } from '../../auth/components/AuthBrandElements'

// img
import avatars1 from '../../../assets/images/avatars/01.png'

const LockScreen = () => {
   let history = useNavigate()
   return (
      <AuthLayoutShell brandHref="/dashboard">
         <Image src={avatars1} className="rounded avatar-80 mb-3" alt="" />
         <h2 className="mb-2" style={{ fontSize: '1.35rem', fontWeight: 600, color: '#0f172a' }}>Session Locked</h2>
         <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>Enter your password to unlock your workspace.</p>
         <Form>
            <Form.Group className="mb-4" controlId="password">
               <Form.Label style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#334155', marginBottom: '6px' }}>
                  Password
               </Form.Label>
               <Form.Control
                  type="password"
                  placeholder="Enter your password"
                  className="ks-auth-input"
               />
            </Form.Group>
            <Button
               onClick={() => history('/dashboard')}
               type="button"
               variant="primary"
               className="w-100 ks-auth-btn"
            >
               Unlock
            </Button>
         </Form>
      </AuthLayoutShell>
   )
}

export default LockScreen
