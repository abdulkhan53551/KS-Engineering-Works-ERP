import React from 'react'
import { Link } from 'react-router-dom'
import { AuthLayoutShell } from '../../auth/components/AuthBrandElements'

const ConfirmMail = () => {
    return (
        <AuthLayoutShell
            title="Check your email"
            subtitle="We sent a password reset link to your registered email address."
            brandHref="/dashboard"
        >
            <div className="d-inline-block w-100">
                <Link
                    to="/dashboard"
                    className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
                    style={{ height: '42px', borderRadius: '8px', fontWeight: 600, fontSize: '0.9rem' }}
                >
                    Back to Home
                </Link>
            </div>
        </AuthLayoutShell>
    )
}

export default ConfirmMail;
