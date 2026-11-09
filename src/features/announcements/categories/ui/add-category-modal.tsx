"use client";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import FormError from "@/shared/ui/form-error";

import { useAddCategory } from "../hooks/use-add-category";

export function AddCategoryModal() {
  const { form, error, isOpen, setIsOpen, onSubmit } = useAddCategory();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="link"
          className="h-auto p-0 text-[13px]"
          onClick={() => setIsOpen(true)}
          data-testid="add-category-button"
        >
          New category
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New category</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            id="category-form"
            onSubmit={(event) => {
              // Rendered inside the announcement form: don't submit that too.
              event.stopPropagation();
              form.handleSubmit(onSubmit)(event);
            }}
            className="space-y-6 mt-6"
          >
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error ? <FormError message={error} /> : null}
          </form>
        </Form>

        <DialogFooter>
          <Button
            type="submit"
            isLoading={form.formState.isSubmitting}
            form="category-form"
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
