import { z } from 'zod';
export type PasswordlessOptions = {
    /**
     * Where auth routes live. Defaults to `/auth`.
     */
    basePath?: string;
    /**
     * Roles allowed to use Better Auth's admin endpoints. Defaults to `['admin']`.
     */
    adminRoles?: string[];
    /**
     * Role given to new users. Defaults to `user`.
     */
    defaultRole?: string;
    /**
     * Passkey settings. Set `rpID` to your root domain to share passkeys across subdomains.
     */
    passkey?: {
        rpID?: string;
    } | false;
    otpEmail?: (params: {
        appName: string;
        otp: string;
    }) => {
        subject: string;
        text: string;
        html?: string;
    };
    /**
     * Seconds a code stays valid. Defaults to 300.
     */
    otpExpiresIn?: number;
    /**
     * Extra Better Auth plugins.
     */
    plugins?: any[];
    /**
     * Extra Better Auth options, merged last.
     */
    options?: Record<string, any>;
};
/**
 * Passwordless auth with Better Auth: email one-time codes, passkeys, roles,
 * Turnstile on the code form, and database-backed rate limits.
 *
 * @param {PasswordlessOptions} [options]
 */
export declare function passwordless(options?: PasswordlessOptions): {
    basePath: string;
    /** Settings this preset reads from the env. */
    config: {
        BETTER_AUTH_SECRET: z.ZodString;
        EMAIL_FROM: z.ZodEmail;
        TURNSTILE_SECRET_KEY: z.ZodOptional<z.ZodString>;
    };
    /**
     * @param {{ db: any, env: Record<string, any>, config: any, adapter: import('./d1.js').DatabaseAdapter }} deps
     */
    create({ db, env, config, adapter }: {
        db: any;
        env: Record<string, any>;
        config: any;
        adapter: import('./d1.js').DatabaseAdapter;
    }): import("better-auth").Auth<{
        appName: any;
        baseURL: any;
        basePath: string;
        secret: any;
        trustedOrigins: any;
        database: (options: import("better-auth").BetterAuthOptions) => import("better-auth").DBAdapter<import("better-auth").BetterAuthOptions>;
        rateLimit: {
            enabled: boolean;
            storage: "database";
        };
        advanced: {
            ipAddress: {
                ipAddressHeaders: string[];
            };
        };
        plugins: [{
            id: "email-otp";
            version: string;
            init(ctx: import("better-auth").AuthContext): {
                options: {
                    emailVerification: {
                        sendVerificationEmail(data: {
                            user: import("better-auth").User;
                            url: string;
                            token: string;
                        }, request: Request | undefined): Promise<void>;
                    };
                };
            } | undefined;
            endpoints: {
                sendVerificationOTP: import("better-auth").StrictEndpoint<"/email-otp/send-verification-otp", {
                    method: "POST";
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<void>>[];
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        type: import("zod").ZodEnum<{
                            "sign-in": "sign-in";
                            "change-email": "change-email";
                            "email-verification": "email-verification";
                            "forget-password": "forget-password";
                        }>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                createVerificationOTP: import("better-auth").StrictEndpoint<string, {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        type: import("zod").ZodEnum<{
                            "sign-in": "sign-in";
                            "change-email": "change-email";
                            "email-verification": "email-verification";
                            "forget-password": "forget-password";
                        }>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "string";
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, string>;
                getVerificationOTP: import("better-auth").StrictEndpoint<string, {
                    method: "GET";
                    query: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        type: import("zod").ZodEnum<{
                            "sign-in": "sign-in";
                            "change-email": "change-email";
                            "email-verification": "email-verification";
                            "forget-password": "forget-password";
                        }>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                "200": {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    otp: {
                                                        type: string;
                                                        nullable: boolean;
                                                        description: string;
                                                    };
                                                };
                                                required: string[];
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    otp: null;
                } | {
                    otp: string;
                }>;
                checkVerificationOTP: import("better-auth").StrictEndpoint<"/email-otp/check-verification-otp", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        type: import("zod").ZodEnum<{
                            "sign-in": "sign-in";
                            "change-email": "change-email";
                            "email-verification": "email-verification";
                            "forget-password": "forget-password";
                        }>;
                        otp: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                verifyEmailOTP: import("better-auth").StrictEndpoint<"/email-otp/verify-email", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        otp: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    status: {
                                                        type: string;
                                                        description: string;
                                                        enum: boolean[];
                                                    };
                                                    token: {
                                                        type: string;
                                                        nullable: boolean;
                                                        description: string;
                                                    };
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                                required: string[];
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    status: boolean;
                    token: string;
                    user: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        email: string;
                        emailVerified: boolean;
                        name: string;
                        image?: string | null | undefined;
                    } & Record<string, any>;
                } | {
                    status: boolean;
                    token: null;
                    user: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        email: string;
                        emailVerified: boolean;
                        name: string;
                        image?: string | null | undefined;
                    } & Record<string, any>;
                }>;
                signInEmailOTP: import("better-auth").StrictEndpoint<"/sign-in/email-otp", {
                    method: "POST";
                    body: import("zod").ZodIntersection<import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        otp: import("zod").ZodString;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        image: import("zod").ZodOptional<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>, import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    token: {
                                                        type: string;
                                                        description: string;
                                                    };
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                                required: string[];
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    token: string;
                    user: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        email: string;
                        emailVerified: boolean;
                        name: string;
                        image?: string | null | undefined;
                    };
                }>;
                requestPasswordResetEmailOTP: import("better-auth").StrictEndpoint<"/email-otp/request-password-reset", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                        description: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                forgetPasswordEmailOTP: import("better-auth").StrictEndpoint<"/forget-password/email-otp", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                        description: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                resetPasswordEmailOTP: import("better-auth").StrictEndpoint<"/email-otp/reset-password", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        otp: import("zod").ZodString;
                        password: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                requestEmailChangeEmailOTP: import("better-auth").StrictEndpoint<"/email-otp/request-email-change", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        newEmail: import("zod").ZodString;
                        otp: import("zod").ZodOptional<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            session: Record<string, any> & {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                            user: Record<string, any> & {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                email: string;
                                emailVerified: boolean;
                                name: string;
                                image?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                changeEmailEmailOTP: import("better-auth").StrictEndpoint<"/email-otp/change-email", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        newEmail: import("zod").ZodString;
                        otp: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            session: Record<string, any> & {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                            user: Record<string, any> & {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                email: string;
                                emailVerified: boolean;
                                name: string;
                                image?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
            };
            hooks: {
                after: {
                    matcher(context: import("better-auth").HookEndpointContext): boolean;
                    handler: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<void>>;
                }[];
            };
            rateLimit: ({
                pathMatcher(path: string): path is "/email-otp/send-verification-otp";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/check-verification-otp";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/verify-email";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/sign-in/email-otp";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/request-password-reset";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/reset-password";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/forget-password/email-otp";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/request-email-change";
                window: number;
                max: number;
            } | {
                pathMatcher(path: string): path is "/email-otp/change-email";
                window: number;
                max: number;
            })[];
            options: import("better-auth/plugins").EmailOTPOptions;
            $ERROR_CODES: {
                OTP_EXPIRED: import("better-auth").RawError<"OTP_EXPIRED">;
                INVALID_OTP: import("better-auth").RawError<"INVALID_OTP">;
                TOO_MANY_ATTEMPTS: import("better-auth").RawError<"TOO_MANY_ATTEMPTS">;
            };
        }, {
            id: "admin";
            version: string;
            init(authContext: import("better-auth").AuthContext): {
                options: {
                    databaseHooks: {
                        user: {
                            create: {
                                before(user: {
                                    id: string;
                                    createdAt: Date;
                                    updatedAt: Date;
                                    email: string;
                                    emailVerified: boolean;
                                    name: string;
                                    image?: string | null | undefined;
                                } & Record<string, unknown>): Promise<{
                                    data: {
                                        id: string;
                                        createdAt: Date;
                                        updatedAt: Date;
                                        email: string;
                                        emailVerified: boolean;
                                        name: string;
                                        image?: string | null | undefined;
                                        role: string;
                                    };
                                }>;
                            };
                        };
                        session: {
                            create: {
                                before(session: {
                                    id: string;
                                    createdAt: Date;
                                    updatedAt: Date;
                                    userId: string;
                                    expiresAt: Date;
                                    token: string;
                                    ipAddress?: string | null | undefined;
                                    userAgent?: string | null | undefined;
                                } & Record<string, unknown>, ctx: import("better-auth").GenericEndpointContext | null): Promise<void>;
                            };
                        };
                    };
                };
            };
            hooks: {
                after: {
                    matcher(context: import("better-auth").HookEndpointContext): boolean;
                    handler: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<import("better-auth/plugins").SessionWithImpersonatedBy[] | undefined>>;
                }[];
            };
            endpoints: {
                setRole: import("better-auth").StrictEndpoint<"/admin/set-role", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                        role: import("zod").ZodUnion<readonly [import("zod").ZodString, import("zod").ZodArray<import("zod").ZodString>]>;
                    }, import("zod/v4/core").$strip>;
                    requireHeaders: true;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                        $Infer: {
                            body: {
                                userId: string;
                                role: "admin" | "user" | ("admin" | "user")[];
                            };
                        };
                    };
                }, {
                    user: import("better-auth/plugins").UserWithRole;
                }>;
                getUser: import("better-auth").StrictEndpoint<"/admin/get-user", {
                    method: "GET";
                    query: import("zod").ZodObject<{
                        id: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, import("better-auth/plugins").UserWithRole>;
                createUser: import("better-auth").StrictEndpoint<"/admin/create-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        email: import("zod").ZodString;
                        password: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodString;
                        role: import("zod").ZodOptional<import("zod").ZodUnion<readonly [import("zod").ZodString, import("zod").ZodArray<import("zod").ZodString>]>>;
                        data: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                        $Infer: {
                            body: {
                                email: string;
                                password?: string | undefined;
                                name: string;
                                role?: "admin" | "user" | ("admin" | "user")[] | undefined;
                                data?: Record<string, any> | undefined;
                            };
                        };
                    };
                }, {
                    user: import("better-auth/plugins").UserWithRole;
                }>;
                adminUpdateUser: import("better-auth").StrictEndpoint<"/admin/update-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                        data: import("zod").ZodRecord<import("zod").ZodAny, import("zod").ZodAny>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, import("better-auth/plugins").UserWithRole>;
                listUsers: import("better-auth").StrictEndpoint<"/admin/list-users", {
                    method: "GET";
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    query: import("zod").ZodObject<{
                        searchValue: import("zod").ZodOptional<import("zod").ZodString>;
                        searchField: import("zod").ZodOptional<import("zod").ZodEnum<{
                            email: "email";
                            name: "name";
                        }>>;
                        searchOperator: import("zod").ZodOptional<import("zod").ZodEnum<{
                            contains: "contains";
                            starts_with: "starts_with";
                            ends_with: "ends_with";
                        }>>;
                        limit: import("zod").ZodOptional<import("zod").ZodUnion<[import("zod").ZodString, import("zod").ZodNumber]>>;
                        offset: import("zod").ZodOptional<import("zod").ZodUnion<[import("zod").ZodString, import("zod").ZodNumber]>>;
                        sortBy: import("zod").ZodOptional<import("zod").ZodString>;
                        sortDirection: import("zod").ZodOptional<import("zod").ZodEnum<{
                            asc: "asc";
                            desc: "desc";
                        }>>;
                        filterField: import("zod").ZodOptional<import("zod").ZodString>;
                        filterValue: import("zod").ZodOptional<import("zod").ZodUnion<[import("zod").ZodUnion<[import("zod").ZodUnion<[import("zod").ZodUnion<[import("zod").ZodString, import("zod").ZodNumber]>, import("zod").ZodBoolean]>, import("zod").ZodArray<import("zod").ZodString>]>, import("zod").ZodArray<import("zod").ZodNumber>]>>;
                        filterOperator: import("zod").ZodOptional<import("zod").ZodEnum<{
                            in: "in";
                            lte: "lte";
                            eq: "eq";
                            ne: "ne";
                            lt: "lt";
                            gt: "gt";
                            gte: "gte";
                            not_in: "not_in";
                            contains: "contains";
                            starts_with: "starts_with";
                            ends_with: "ends_with";
                        }>>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    users: {
                                                        type: string;
                                                        items: {
                                                            $ref: string;
                                                        };
                                                    };
                                                    total: {
                                                        type: string;
                                                    };
                                                    limit: {
                                                        type: string;
                                                    };
                                                    offset: {
                                                        type: string;
                                                    };
                                                };
                                                required: string[];
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    users: import("better-auth/plugins").UserWithRole[];
                    total: number;
                }>;
                listUserSessions: import("better-auth").StrictEndpoint<"/admin/list-user-sessions", {
                    method: "POST";
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    sessions: {
                                                        type: string;
                                                        items: {
                                                            $ref: string;
                                                        };
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    sessions: import("better-auth/plugins").SessionWithImpersonatedBy[];
                }>;
                unbanUser: import("better-auth").StrictEndpoint<"/admin/unban-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    user: import("better-auth/plugins").UserWithRole;
                }>;
                banUser: import("better-auth").StrictEndpoint<"/admin/ban-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                        banReason: import("zod").ZodOptional<import("zod").ZodString>;
                        banExpiresIn: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    user: import("better-auth/plugins").UserWithRole;
                }>;
                impersonateUser: import("better-auth").StrictEndpoint<"/admin/impersonate-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    session: {
                                                        $ref: string;
                                                    };
                                                    user: {
                                                        $ref: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    session: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        userId: string;
                        expiresAt: Date;
                        token: string;
                        ipAddress?: string | null | undefined;
                        userAgent?: string | null | undefined;
                    };
                    user: import("better-auth/plugins").UserWithRole;
                }>;
                stopImpersonating: import("better-auth").StrictEndpoint<"/admin/stop-impersonating", {
                    method: "POST";
                    requireHeaders: true;
                }, {
                    session: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        userId: string;
                        expiresAt: Date;
                        token: string;
                        ipAddress?: string | null | undefined;
                        userAgent?: string | null | undefined;
                    } & Record<string, any>;
                    user: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        email: string;
                        emailVerified: boolean;
                        name: string;
                        image?: string | null | undefined;
                    } & Record<string, any>;
                }>;
                revokeUserSession: import("better-auth").StrictEndpoint<"/admin/revoke-user-session", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        sessionToken: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                revokeUserSessions: import("better-auth").StrictEndpoint<"/admin/revoke-user-sessions", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                removeUser: import("better-auth").StrictEndpoint<"/admin/remove-user", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    success: boolean;
                }>;
                setUserPassword: import("better-auth").StrictEndpoint<"/admin/set-user-password", {
                    method: "POST";
                    body: import("zod").ZodObject<{
                        newPassword: import("zod").ZodString;
                        userId: import("zod").ZodCoercedString<unknown>;
                    }, import("zod/v4/core").$strip>;
                    use: import("better-auth").Middleware<import("better-auth").MiddlewareOptions, (inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
                        session: {
                            user: import("better-auth/plugins").UserWithRole;
                            session: {
                                id: string;
                                createdAt: Date;
                                updatedAt: Date;
                                userId: string;
                                expiresAt: Date;
                                token: string;
                                ipAddress?: string | null | undefined;
                                userAgent?: string | null | undefined;
                            };
                        };
                    }>>[];
                    metadata: {
                        openapi: {
                            operationId: string;
                            summary: string;
                            description: string;
                            responses: {
                                200: {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    status: {
                                                        type: string;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                }, {
                    status: boolean;
                }>;
                userHasPermission: import("better-auth").StrictEndpoint<"/admin/has-permission", {
                    method: "POST";
                    body: import("zod").ZodIntersection<import("zod").ZodObject<{
                        userId: import("zod").ZodOptional<import("zod").ZodCoercedString<unknown>>;
                        role: import("zod").ZodOptional<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>, import("zod").ZodXor<readonly [import("zod").ZodObject<{
                        permission: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodArray<import("zod").ZodString>>;
                    }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                        permissions: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodArray<import("zod").ZodString>>;
                    }, import("zod/v4/core").$strip>]>>;
                    metadata: {
                        openapi: {
                            description: string;
                            requestBody: {
                                content: {
                                    "application/json": {
                                        schema: {
                                            type: "object";
                                            properties: {
                                                permissions: {
                                                    type: string;
                                                    description: string;
                                                };
                                            };
                                            required: string[];
                                        };
                                    };
                                };
                            };
                            responses: {
                                "200": {
                                    description: string;
                                    content: {
                                        "application/json": {
                                            schema: {
                                                type: "object";
                                                properties: {
                                                    error: {
                                                        type: string;
                                                    };
                                                    success: {
                                                        type: string;
                                                    };
                                                };
                                                required: string[];
                                            };
                                        };
                                    };
                                };
                            };
                        };
                        $Infer: {
                            body: {
                                permissions: {
                                    readonly user?: ("ban" | "create" | "delete" | "get" | "impersonate" | "impersonate-admins" | "list" | "set-email" | "set-password" | "set-phone" | "set-role" | "update")[] | undefined;
                                    readonly session?: ("delete" | "list" | "revoke")[] | undefined;
                                };
                            } & {
                                userId?: string | undefined;
                                role?: "admin" | "user" | undefined;
                            };
                        };
                    };
                }, {
                    error: null;
                    success: boolean;
                }>;
            };
            $ERROR_CODES: {
                USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: import("better-auth").RawError<"USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL">;
                FAILED_TO_CREATE_USER: import("better-auth").RawError<"FAILED_TO_CREATE_USER">;
                USER_ALREADY_EXISTS: import("better-auth").RawError<"USER_ALREADY_EXISTS">;
                YOU_CANNOT_BAN_YOURSELF: import("better-auth").RawError<"YOU_CANNOT_BAN_YOURSELF">;
                YOU_ARE_NOT_ALLOWED_TO_CHANGE_USERS_ROLE: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_CHANGE_USERS_ROLE">;
                YOU_ARE_NOT_ALLOWED_TO_CREATE_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_CREATE_USERS">;
                YOU_ARE_NOT_ALLOWED_TO_LIST_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_LIST_USERS">;
                YOU_ARE_NOT_ALLOWED_TO_LIST_USERS_SESSIONS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_LIST_USERS_SESSIONS">;
                YOU_ARE_NOT_ALLOWED_TO_BAN_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_BAN_USERS">;
                YOU_ARE_NOT_ALLOWED_TO_IMPERSONATE_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_IMPERSONATE_USERS">;
                YOU_ARE_NOT_ALLOWED_TO_REVOKE_USERS_SESSIONS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_REVOKE_USERS_SESSIONS">;
                YOU_ARE_NOT_ALLOWED_TO_DELETE_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_DELETE_USERS">;
                YOU_ARE_NOT_ALLOWED_TO_SET_USERS_PASSWORD: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_SET_USERS_PASSWORD">;
                BANNED_USER: import("better-auth").RawError<"BANNED_USER">;
                YOU_ARE_NOT_ALLOWED_TO_GET_USER: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_GET_USER">;
                NO_DATA_TO_UPDATE: import("better-auth").RawError<"NO_DATA_TO_UPDATE">;
                YOU_ARE_NOT_ALLOWED_TO_UPDATE_USERS: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_UPDATE_USERS">;
                YOU_CANNOT_REMOVE_YOURSELF: import("better-auth").RawError<"YOU_CANNOT_REMOVE_YOURSELF">;
                YOU_ARE_NOT_ALLOWED_TO_SET_NON_EXISTENT_VALUE: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_SET_NON_EXISTENT_VALUE">;
                YOU_CANNOT_IMPERSONATE_ADMINS: import("better-auth").RawError<"YOU_CANNOT_IMPERSONATE_ADMINS">;
                INVALID_ROLE_TYPE: import("better-auth").RawError<"INVALID_ROLE_TYPE">;
                YOU_ARE_NOT_ALLOWED_TO_SET_USERS_EMAIL: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_SET_USERS_EMAIL">;
                YOU_ARE_NOT_ALLOWED_TO_SET_USERS_PHONE_NUMBER: import("better-auth").RawError<"YOU_ARE_NOT_ALLOWED_TO_SET_USERS_PHONE_NUMBER">;
                PASSWORD_CANNOT_BE_UPDATED_VIA_UPDATE_USER: import("better-auth").RawError<"PASSWORD_CANNOT_BE_UPDATED_VIA_UPDATE_USER">;
                USER_ID_CANNOT_BE_UPDATED: import("better-auth").RawError<"USER_ID_CANNOT_BE_UPDATED">;
            };
            schema: {
                user: {
                    fields: {
                        role: {
                            type: "string";
                            required: false;
                            input: false;
                        };
                        banned: {
                            type: "boolean";
                            defaultValue: false;
                            required: false;
                            input: false;
                        };
                        banReason: {
                            type: "string";
                            required: false;
                            input: false;
                        };
                        banExpires: {
                            type: "date";
                            required: false;
                            input: false;
                        };
                    };
                };
                session: {
                    fields: {
                        impersonatedBy: {
                            type: "string";
                            required: false;
                            input: false;
                        };
                    };
                };
            };
            options: NoInfer<{
                adminRoles: string[];
                defaultRole: string;
            }>;
        }, {
            id: "open-api";
            version: string;
            endpoints: {
                generateOpenAPISchema: import("better-auth").StrictEndpoint<"/open-api/generate-schema", {
                    method: "GET";
                }, {
                    openapi: string;
                    info: {
                        title: string;
                        description: string;
                        version: string;
                    };
                    components: {
                        securitySchemes: {
                            apiKeyCookie: {
                                type: string;
                                in: string;
                                name: string;
                                description: string;
                            };
                            bearerAuth: {
                                type: string;
                                scheme: string;
                                description: string;
                            };
                        };
                        schemas: {
                            [x: string]: import("better-auth/plugins").OpenAPIModelSchema;
                        };
                    };
                    security: {
                        apiKeyCookie: never[];
                        bearerAuth: never[];
                    }[];
                    servers: {
                        url: string;
                    }[];
                    tags: {
                        name: string;
                        description: string;
                    }[];
                    paths: Record<string, import("better-auth/plugins").Path>;
                }>;
                openAPIReference: import("better-auth").StrictEndpoint<import("better-auth").LiteralString | "/reference", {
                    method: "GET";
                    metadata: {
                        readonly scope: "server";
                    };
                }, Response>;
            };
            options: NoInfer<import("better-auth/plugins").OpenAPIOptions>;
        }, ...any[]];
    }>;
};
export type AuthPreset = ReturnType<typeof passwordless>;
export type KitContext = import('hono').Context<import('./types.js').KitEnv>;
/** @typedef {ReturnType<typeof passwordless>} AuthPreset */
/** @typedef {import('hono').Context<import('./types.js').KitEnv>} KitContext */
/**
 * The Better Auth instance for this request, created on first use.
 *
 * @param {KitContext} c
 * @returns {ReturnType<AuthPreset['create']>}
 */
export declare function getAuth(c: KitContext): ReturnType<AuthPreset['create']>;
/** Loads the session if there is one. Routes can check `c.var.user`. */
export declare const optionalAuth: () => import("hono").MiddlewareHandler<import("./types.js").KitEnv, any, any, Response>;
/**
 * Rejects the request with a 401 problem unless someone is signed in.
 * With roles, also rejects with a 403 problem unless the user has one of them.
 *
 * @param {...string} roles
 */
export declare const requireAuth: (...roles: string[]) => import("hono").MiddlewareHandler<import("./types.js").KitEnv, any, any, Response>;
/** Shorthand for `requireAuth(...roles)`. */
export declare const requireRole: (/** @type {string[]} */ ...roles: string[]) => import("hono").MiddlewareHandler<import("./types.js").KitEnv, any, any, Response>;
/**
 * Whether the user has any of the roles. Better Auth stores several roles comma-separated.
 *
 * @param {{ role?: string | null }} user
 * @param {...string} roles
 */
export declare const hasRole: (user: {
    role?: string | null;
}, ...roles: string[]) => boolean;
/**
 * The signed-in user. Use in routes behind `requireAuth()`.
 *
 * @param {KitContext} c
 */
export declare function currentUser(c: KitContext): import("./types.js").User;
/**
 * Passes a request to Better Auth and converts its error bodies to Problem Details.
 *
 * @param {KitContext} c
 */
export declare function handleAuthRequest(c: KitContext): Promise<Response>;
