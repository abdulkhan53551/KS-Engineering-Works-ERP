import Joi from 'joi';

const moduleNumberingSchema = (label) =>
    Joi.object({
        prefix: Joi.string()
            .trim()
            .min(1)
            .max(20)
            .pattern(/^[A-Za-z0-9/._-]+$/)
            .required()
            .messages({
                'string.empty': `${label} prefix is required.`,
                'any.required': `${label} prefix is required.`,
                'string.min': `${label} prefix must be at least 1 character.`,
                'string.max': `${label} prefix cannot exceed 20 characters.`,
                'string.pattern.base': `${label} prefix can only contain letters, numbers, '/', '-', '.', and '_'.`
            }),
        separator: Joi.string()
            .valid('/', '-', '.', '')
            .default('-')
            .messages({
                'any.only': `${label} separator must be '/', '-', '.', or None.`
            }),
        yearFormat: Joi.string()
            .valid('NONE', 'YYYY', 'YY-YY')
            .default('NONE')
            .messages({
                'any.only': `${label} year format must be NONE, YYYY, or YY-YY.`
            }),
        paddingDigits: Joi.number()
            .integer()
            .min(2)
            .max(6)
            .default(4)
            .messages({
                'number.base': `${label} digit padding must be a valid number.`,
                'number.integer': `${label} digit padding must be a whole number.`,
                'number.min': `${label} digit padding must be at least 2 digits.`,
                'number.max': `${label} digit padding cannot exceed 6 digits.`
            }),
        startNumber: Joi.number()
            .integer()
            .min(1)
            .max(999999)
            .required()
            .messages({
                'number.base': `${label} starting sequence # must be a valid number.`,
                'any.required': `${label} starting sequence # is required.`,
                'number.integer': `${label} starting sequence # must be a whole number.`,
                'number.min': `${label} starting sequence # must be at least 1.`,
                'number.max': `${label} starting sequence # cannot exceed 999999.`
            })
    });

export const settingsValidationSchema = Joi.object({
    numbering: Joi.object({
        invoice: moduleNumberingSchema('Tax Invoice').optional(),
        quotation: moduleNumberingSchema('Quotation').optional(),
        challan: moduleNumberingSchema('Delivery Challan').optional(),
        proforma: moduleNumberingSchema('Proforma Invoice').optional(),
        paymentReceipt: moduleNumberingSchema('Payment Receipt').optional(),
        vendorPayment: moduleNumberingSchema('Vendor Payment').optional()
    }).optional(),
    defaults: Joi.object({
        quotation: Joi.object({
            termsAndConditions: Joi.string().max(10000).allow('', null).optional().messages({
                'string.max': 'Quotation Terms & Conditions cannot exceed 10,000 characters.'
            }),
            specialNotes: Joi.string().max(10000).allow('', null).optional().messages({
                'string.max': 'Quotation Special Notes cannot exceed 10,000 characters.'
            }),
            paymentTerms: Joi.string().max(255).allow('', null).optional().messages({
                'string.max': 'Payment Terms cannot exceed 255 characters.'
            }),
            deliveryPeriod: Joi.string().max(255).allow('', null).optional().messages({
                'string.max': 'Delivery Period cannot exceed 255 characters.'
            }),
            freightBasis: Joi.string().max(255).allow('', null).optional().messages({
                'string.max': 'Freight Basis cannot exceed 255 characters.'
            }),
            warrantyTerms: Joi.string().max(255).allow('', null).optional().messages({
                'string.max': 'Warranty Terms cannot exceed 255 characters.'
            })
        }).optional(),
        invoice: Joi.object({
            dueDays: Joi.number().integer().min(0).max(3650).required().messages({
                'number.base': 'Payment Due Days must be a valid number.',
                'any.required': 'Payment Due Days is required.',
                'number.integer': 'Payment Due Days must be a whole number.',
                'number.min': 'Payment Due Days cannot be negative.',
                'number.max': 'Payment Due Days cannot exceed 3650 days.'
            }),
            autoRoundOff: Joi.boolean().optional(),
            termsAndConditions: Joi.string().max(10000).allow('', null).optional().messages({
                'string.max': 'Invoice Terms & Conditions cannot exceed 10,000 characters.'
            })
        }).optional(),
        challan: Joi.object({
            termsAndConditions: Joi.string().max(5000).allow('', null).optional().messages({
                'string.max': 'Challan Remarks / Dispatch Instructions cannot exceed 5,000 characters.'
            })
        }).optional(),
        print: Joi.object({
            showBankOnQuotation: Joi.boolean().optional(),
            showSignatureOnPdf: Joi.boolean().optional()
        }).optional()
    }).optional()
});

const buildModulePatternPrefix = (cfg = {}) => {
    const cleanPrefix = (cfg.prefix || '').trim();
    const sep = cfg.separator !== undefined && cfg.separator !== null ? cfg.separator : '-';
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    let yearPart = '';
    if (cfg.yearFormat === 'YYYY') {
        yearPart = String(year);
    } else if (cfg.yearFormat === 'YY-YY') {
        const fyStart = month >= 4 ? year : year - 1;
        const fyEnd = (fyStart + 1) % 100;
        yearPart = `${String(fyStart).slice(-2)}-${String(fyEnd).padStart(2, '0')}`;
    }

    const parts = [];
    if (cleanPrefix) parts.push(cleanPrefix);
    if (yearPart) parts.push(yearPart);
    return parts.length > 0 ? `${parts.join(sep)}${sep}` : '';
};

/**
 * Validates firm settings object on the frontend using Joi + cross-field pattern checks.
 * Returns { isValid, errors, firstErrorPath, firstErrorMessage }.
 */
export const validateFirmSettings = (settings) => {
    const errors = {};
    const { error } = settingsValidationSchema.validate(settings || {}, {
        abortEarly: false,
        allowUnknown: false
    });

    if (error) {
        error.details.forEach((detail) => {
            const path = detail.path.join('.');
            if (path && !errors[path]) {
                errors[path] = detail.message;
            }
        });
    }

    const recCfg = settings?.numbering?.paymentReceipt;
    const payCfg = settings?.numbering?.vendorPayment;
    if (recCfg?.prefix?.trim() && payCfg?.prefix?.trim()) {
        const recPattern = buildModulePatternPrefix(recCfg);
        const payPattern = buildModulePatternPrefix(payCfg);
        if (recPattern && recPattern === payPattern && !errors['numbering.vendorPayment.prefix']) {
            errors['numbering.vendorPayment.prefix'] =
                'Vendor Payment numbering pattern cannot be identical to Payment Receipt pattern.';
        }
    }

    const errorKeys = Object.keys(errors);
    return {
        isValid: errorKeys.length === 0,
        errors,
        firstErrorPath: errorKeys[0] || null,
        firstErrorMessage: errorKeys[0] ? errors[errorKeys[0]] : null
    };
};
