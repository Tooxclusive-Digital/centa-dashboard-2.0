"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Form } from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";

import { useLocationForm } from "../hooks/use-location-form";
import { LocationFields } from "./location-fields";
import { OfficePosition } from "./office-position";

type Props = { isOpen: boolean; onClose: () => void };

const FORM_ID = "new-office-form";

/** Adds an office without leaving the form that needs it. */
export const LocationModal = ({ isOpen, onClose }: Props) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-w-3xl">
      <NewOffice onClose={onClose} />
    </DialogContent>
  </Dialog>
);

/** Its own component, so each opening starts empty. */
function NewOffice({ onClose }: { onClose: () => void }) {
  const { form, pin, pinError, positionRef, placePin, pickPlace, google, dropGoogle, error, submit } =
    useLocationForm({ onDone: onClose });

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add office</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form id={FORM_ID} onSubmit={submit}>
          <LocationFields google={google} onPick={pickPlace} />
        </form>
      </Form>
      <div ref={positionRef} className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-ink">Map position</h3>
        <OfficePosition
          pin={pin}
          onPin={placePin}
          google={google}
          onGoogleUnavailable={dropGoogle}
          error={pinError}
        />
      </div>
      {error ? <FormError message={error} /> : null}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form={FORM_ID} isLoading={form.formState.isSubmitting}>
          Add office
        </Button>
      </DialogFooter>
    </>
  );
}
