import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const moduleSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  slug: z.string().min(2, "Slug deve ter pelo menos 2 caracteres").regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Preço não pode ser negativo"),
  icon: z.string().optional(),
  is_active: z.boolean().default(true),
});

type ModuleFormData = z.infer<typeof moduleSchema>;

interface Module {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number | null;
  is_active: boolean | null;
  icon: string | null;
}

interface ModuleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  module?: Module | null;
  onSuccess: () => void;
}

export function ModuleFormDialog({ open, onOpenChange, module, onSuccess }: ModuleFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const isEditing = !!module;

  const form = useForm<ModuleFormData>({
    resolver: zodResolver(moduleSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      price: 0,
      icon: "",
      is_active: true,
    },
  });

  useEffect(() => {
    if (module) {
      form.reset({
        name: module.name,
        slug: module.slug,
        description: module.description || "",
        price: module.price || 0,
        icon: module.icon || "",
        is_active: module.is_active ?? true,
      });
    } else {
      form.reset({
        name: "",
        slug: "",
        description: "",
        price: 0,
        icon: "",
        is_active: true,
      });
    }
  }, [module, form]);

  const onSubmit = async (data: ModuleFormData) => {
    setIsLoading(true);
    try {
      if (isEditing && module) {
        const { error } = await supabase
          .from("modules")
          .update({
            name: data.name,
            slug: data.slug,
            description: data.description || null,
            price: data.price,
            icon: data.icon || null,
            is_active: data.is_active,
          })
          .eq("id", module.id);

        if (error) throw error;
        toast.success("Módulo atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("modules").insert({
          name: data.name,
          slug: data.slug,
          description: data.description || null,
          price: data.price,
          icon: data.icon || null,
          is_active: data.is_active,
        });

        if (error) throw error;
        toast.success("Módulo criado com sucesso!");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving module:", error);
      if (error.code === "23505") {
        toast.error("Já existe um módulo com esse slug");
      } else {
        toast.error("Erro ao salvar módulo");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Módulo" : "Novo Módulo"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Edite as informações do módulo"
              : "Preencha as informações para criar um novo módulo"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: PDV" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: pdv" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descreva o módulo..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ícone (Lucide)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: ShoppingCart" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Ativo</FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Módulo disponível para uso nos planos
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Salvar" : "Criar Módulo"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
