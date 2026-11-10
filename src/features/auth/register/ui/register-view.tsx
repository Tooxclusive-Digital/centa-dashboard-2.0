"use client";

import { Fragment, useEffect, type FormEvent } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  AuthAlert,
  AuthButton,
  AuthFieldHint,
  AuthFormMessage,
  AuthHeaderLink,
  AuthHeading,
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
  AuthSelect,
  AuthShell,
  BriefcaseIcon,
  BuildingIcon,
  CheckIcon,
  MailIcon,
  UsersIcon,
  authCheckboxClass,
  authTextLinkClass,
} from "@/features/auth/shared";

import { useRegister } from "../hooks/use-register";
import { Role } from "../schema/register";

const STEPS = ["Your details", "Your company"] as const;

const ROLE_OPTIONS = [
  { value: Role.SUPER_ADMIN, label: "Director", Icon: BriefcaseIcon },
  { value: Role.HR_MANAGER, label: "HR Manager", Icon: UsersIcon },
] as const;

function SignupProgress({ stage }: { stage: 0 | 1 }) {
  return (
    <ol aria-label="Sign-up progress" className="flex gap-3">
      {STEPS.map((label, i) => {
        const done = i < stage;
        const reached = i <= stage;
        return (
          <li
            key={label}
            aria-current={i === stage ? "step" : undefined}
            className="flex flex-1 flex-col gap-2"
          >
            <span
              className={cn(
                "block h-1 rounded-full",
                reached ? "bg-primary" : "bg-line-soft",
              )}
            />
            <span
              className={cn(
                "flex items-center gap-1.5 text-[13px]",
                reached
                  ? "font-semibold text-primary"
                  : "font-medium text-ink-3",
              )}
            >
              {done ? (
                <>
                  <CheckIcon className="size-3.5" strokeWidth={3} />
                  {label}
                  <span className="sr-only">(completed)</span>
                </>
              ) : (
                `${i + 1} · ${label}`
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function RegisterView() {
  const { form, stage, error, stageError, handleNext, handleBack, handleInvalid, onSubmit } =
    useRegister();

  const { control } = form;

  // Nigeria is the only country we support today, so start with it selected.
  useEffect(() => {
    if (!form.getValues("country")) form.setValue("country", "nigeria");
  }, [form]);

  // Enter on step 1 should advance, not validate step 2's hidden fields.
  const handleFormSubmit =
    stage === 0
      ? (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          handleNext();
        }
      : form.handleSubmit(onSubmit, handleInvalid);

  return (
    <AuthShell
      aside="setup"
      width="wide"
      headerAction={
        <AuthHeaderLink prompt="Already on Centa?" href="/login" label="Log in" />
      }
    >
      <Form {...form}>
        <form
          onSubmit={handleFormSubmit}
          noValidate
          className="flex flex-col gap-[26px]"
        >
          <SignupProgress stage={stage} />

          {/*
            Keyed so step 2 gets new fields. Without a key React reuses step
            1's fields in place, react-hook-form sees "email" renamed to
            "companyName", and drops the email and passwords.
          */}
          {stage === 0 ? (
            <Fragment key="you">
              <AuthHeading
                size="compact"
                title="Create your account"
                description="Let’s start with you. You’ll add your company in the next step."
              />

              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <AuthLabel>First name</AuthLabel>
                        <FormControl>
                          <AuthInput
                            autoComplete="given-name"
                            placeholder="Amaka"
                            {...field}
                          />
                        </FormControl>
                        <AuthFormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <AuthLabel>Last name</AuthLabel>
                        <FormControl>
                          <AuthInput
                            autoComplete="family-name"
                            placeholder="Okafor"
                            {...field}
                          />
                        </FormControl>
                        <AuthFormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <AuthLabel>Work email</AuthLabel>
                      <FormControl>
                        <AuthInput
                          type="email"
                          autoComplete="email"
                          placeholder="name@company.com"
                          leftIcon={<MailIcon />}
                          {...field}
                        />
                      </FormControl>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <AuthLabel>Password</AuthLabel>
                      <FormControl>
                        <AuthPasswordInput
                          autoComplete="new-password"
                          placeholder="Create a password"
                          {...field}
                        />
                      </FormControl>
                      <AuthFieldHint>At least 8 characters.</AuthFieldHint>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="passwordConfirmation"
                  render={({ field }) => (
                    <FormItem>
                      <AuthLabel>Confirm password</AuthLabel>
                      <FormControl>
                        <AuthPasswordInput
                          autoComplete="new-password"
                          placeholder="Type it again"
                          {...field}
                        />
                      </FormControl>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {stageError ? <AuthAlert>{stageError}</AuthAlert> : null}

              <AuthButton type="submit">
                Continue
                <ArrowRightIcon strokeWidth={2} />
              </AuthButton>
            </Fragment>
          ) : (
            <Fragment key="company">
              <AuthHeading
                size="compact"
                title="Tell us about your company"
                description="We’ll use this to set up your workspace."
              />

              <div className="flex flex-col gap-[18px]">
                <FormField
                  control={control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <AuthLabel>Company name</AuthLabel>
                      <FormControl>
                        <AuthInput
                          autoComplete="organization"
                          placeholder="e.g. Acme Ltd"
                          leftIcon={<BuildingIcon />}
                          {...field}
                        />
                      </FormControl>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <AuthLabel>Country</AuthLabel>
                      <FormControl>
                        <AuthSelect
                          name={field.name}
                          ref={field.ref}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value)}
                          onBlur={field.onBlur}
                        >
                          <option value="" disabled>
                            Select country
                          </option>
                          <option value="nigeria">Nigeria</option>
                        </AuthSelect>
                      </FormControl>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <fieldset>
                        <legend className="mb-2 text-sm font-semibold text-ink">
                          Your role
                        </legend>
                        <div className="grid grid-cols-2 gap-3">
                          {ROLE_OPTIONS.map(({ value, label, Icon }) => {
                            const selected = field.value === value;
                            return (
                              <label
                                key={value}
                                className={cn(
                                  "relative flex min-h-16 cursor-pointer items-center gap-3 rounded-[14px] px-3.5 py-3 transition-colors",
                                  "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary/35",
                                  selected
                                    ? "border-2 border-primary bg-[#F2F8F8]"
                                    : "border-[1.5px] border-line bg-white hover:border-[#B8C0C9]",
                                )}
                              >
                                <input
                                  type="radio"
                                  name={field.name}
                                  value={value}
                                  checked={selected}
                                  onChange={() => field.onChange(value)}
                                  onBlur={field.onBlur}
                                  className="sr-only"
                                />
                                <span
                                  className={cn(
                                    "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
                                    selected
                                      ? "bg-primary text-white"
                                      : "bg-[#F1F3F5] text-ink-2",
                                  )}
                                >
                                  <Icon />
                                </span>
                                <span className="text-[15px] font-semibold text-ink">
                                  {label}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="terms"
                  render={({ field }) => (
                    <FormItem>
                      <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-normal text-ink-2">
                        <input
                          type="checkbox"
                          name={field.name}
                          ref={field.ref}
                          checked={Boolean(field.value)}
                          onChange={(e) => field.onChange(e.target.checked)}
                          onBlur={field.onBlur}
                          className={cn(authCheckboxClass, "mt-px")}
                        />
                        <span>
                          I agree to Centa’s{" "}
                          <Link href="/privacy" className={authTextLinkClass}>
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      </label>
                      <AuthFormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {error ? <AuthAlert>{error}</AuthAlert> : null}

              <div className="flex gap-3">
                <AuthButton
                  variant="secondary"
                  width="auto"
                  onClick={handleBack}
                >
                  <ArrowLeftIcon strokeWidth={2} />
                  Back
                </AuthButton>
                <AuthButton
                  type="submit"
                  width="auto"
                  className="flex-1"
                  isLoading={form.formState.isSubmitting}
                  loadingText="Creating your workspace…"
                >
                  Start free trial
                </AuthButton>
              </div>
            </Fragment>
          )}
        </form>
      </Form>
    </AuthShell>
  );
}
