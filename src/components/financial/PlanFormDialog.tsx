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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Plus, X } from "lucide-react";

const planSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  slug: z.string().min(2, "Slug deve ter pelo menos 2 caracteres").regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Preço não pode ser negativo"),
  max_users: z.coerce.number().min(1, "Mínimo de 1 usuário"),
  is_active: z.boolean().default(true),
  is_popular: z.boolean().default(false),
});

type PlanFormData = z.infer<typeof planSchema>;

interface Module {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number | null;
  is_active: boolean | null;
  icon: string | null;
}

interface Plan {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean | null;
  is_popular: boolean | null;
  max_users: number | null;
  features: string[] | null;
}

interface PlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: Plan | null;
  modules: Module[];
  planModuleIds?: string[];
  onSuccess: () => void;
}

export function PlanFormDialog({
  open,
  onOpenChange,
  plan,
  modules,
  planModuleIds = [],
  onSuccess,
}: PlanFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeature, setNewFeature] = useState("");
  const isEditing = !!plan;

  const form = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      price: 0,
      max_users: 5,
      is_active: true,
      is_popular: false,
    },
  });

  useEffect(() => {
    if (plan) {
      form.reset({
        name: plan.name,
        slug: plan.slug,
        description: plan.description || "",
        price: plan.price,
        max_users: plan.max_users || 5,
        is_active: plan.is_active ?? true,
        is_popular: plan.is_popular ?? false,
      });
      setFeatures(plan.features || []);
      setSelectedModules(planModuleIds);
    } else {
      form.reset({
        name: "",
        slug: "",
        description: "",
        price: 0,
        max_users: 5,
        is_active: true,
        is_popular: false,
      });
      setFeatures([]);
      setSelectedModules([]);
    }
  }, [plan, planModuleIds, form]);

  const handleModuleToggle = (moduleId: string) => {
    setSelectedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      setFeatures((prev) => [...prev, newFeature.trim()]);
      setNewFeature("");
    }
  };

  const removeFeature = (index: number) => {
    setFeatures((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: PlanFormData) => {
    setIsLoading(true);
    try {
      let planId: string;

      if (isEditing && plan) {
        const { error } = await supabase
          .from("plans")
          .update({
            name: data.name,
            slug: data.slug,
            description: data.description || null,
            price: data.price,
            max_users: data.max_users,
            is_active: data.is_active,
            is_popular: data.is_popular,
            features: features,
          })
          .eq("id", plan.id);

        if (error) throw error;
        planId = plan.id;

        // Remove existing plan_modules
        await supabase.from("plan_modules").delete().eq("plan_id", plan.id);
      } else {
        const { data: newPlan, error } = await supabase
          .from("plans")
          .insert({
            name: data.name,
            slug: data.slug,
            description: data.description || null,
            price: data.price,
            max_users: data.max_users,
            is_active: data.is_active,
            is_popular: data.is_popular,
            features: features,
          })
          .select()
          .single();

        if (error) throw error;
        planId = newPlan.id;
      }

      // Insert plan_modules
      if (selectedModules.length > 0) {
        const planModules = selectedModules.map((moduleId) => ({
          plan_id: planId,
          module_id: moduleId,
        }));

        const { error: pmError } = await supabase
          .from("plan_modules")
          .insert(planModules);

        if (pmError) throw pmError;
      }

      toast.success(isEditing ? "Plano atualizado!" : "Plano criado!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving plan:", error);
      if (error.code === "23505") {
        toast.error("Já existe um plano com esse slug");
      } else {
        toast.error("Erro ao salvar plano");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Plano" : "Novo Plano"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Edite as informações do plano"
              : "Configure um novo plano de assinatura"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Pro" {...field} />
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
                      <Input placeholder="Ex: pro" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Descreva o plano..." {...field} />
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
                    <FormLabel>Preço Mensal (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="max_users"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Limite de Usuários</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Ativo</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Disponível para contratação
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

              <FormField
                control={form.control}
                name="is_popular"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Popular</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Destacar como popular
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
            </div>

            {/* Modules Selection */}
            <div className="space-y-3">
              <FormLabel>Módulos Incluídos</FormLabel>
              <div className="grid grid-cols-2 gap-2">
                {modules
                  .filter((m) => m.is_active)
                  .map((module) => (
                    <div
                      key={module.id}
                      className="flex items-center space-x-2 rounded-lg border p-3 cursor-pointer hover:bg-muted/50"
                      onClick={() => handleModuleToggle(module.id)}
                    >
                      <Checkbox
                        checked={selectedModules.includes(module.id)}
                        onCheckedChange={() => handleModuleToggle(module.id)}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{module.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {module.description}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Features */}
            <div className="space-y-3">
              <FormLabel>Features (texto)</FormLabel>
              <div className="flex gap-2">
                <Input
                  placeholder="Ex: Suporte prioritário"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addFeature();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addFeature}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {features.map((feature, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {feature}
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      className="ml-1 rounded-full hover:bg-muted p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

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
                {isEditing ? "Salvar" : "Criar Plano"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
