import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Copy,
  ToggleLeft,
  ToggleRight,
  Package,
  Layers,
  Loader2,
  Star,
} from "lucide-react";
import { PlanFormDialog } from "./PlanFormDialog";
import { ModuleFormDialog } from "./ModuleFormDialog";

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

interface PlanModule {
  plan_id: string;
  module_id: string;
}

export function PlansManagement() {
  const [modules, setModules] = useState<Module[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planModules, setPlanModules] = useState<PlanModule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog states
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value || 0);
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [modulesRes, plansRes, planModulesRes] = await Promise.all([
        supabase.from("modules").select("*").order("name"),
        supabase.from("plans").select("*").order("price"),
        supabase.from("plan_modules").select("*"),
      ]);

      if (modulesRes.error) throw modulesRes.error;
      if (plansRes.error) throw plansRes.error;
      if (planModulesRes.error) throw planModulesRes.error;

      setModules(modulesRes.data || []);
      setPlans(
        (plansRes.data || []).map((p) => ({
          ...p,
          features: Array.isArray(p.features) 
            ? (p.features as unknown as string[]) 
            : [],
        }))
      );
      setPlanModules(planModulesRes.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getModulesForPlan = (planId: string): Module[] => {
    const moduleIds = planModules
      .filter((pm) => pm.plan_id === planId)
      .map((pm) => pm.module_id);
    return modules.filter((m) => moduleIds.includes(m.id));
  };

  const getModuleIdsForPlan = (planId: string): string[] => {
    return planModules
      .filter((pm) => pm.plan_id === planId)
      .map((pm) => pm.module_id);
  };

  const handleEditPlan = (plan: Plan) => {
    setSelectedPlan(plan);
    setPlanDialogOpen(true);
  };

  const handleNewPlan = () => {
    setSelectedPlan(null);
    setPlanDialogOpen(true);
  };

  const handleDuplicatePlan = async (plan: Plan) => {
    try {
      const { data: newPlan, error } = await supabase
        .from("plans")
        .insert({
          name: `${plan.name} (cópia)`,
          slug: `${plan.slug}-copy-${Date.now()}`,
          description: plan.description,
          price: plan.price,
          max_users: plan.max_users,
          is_active: false,
          is_popular: false,
          features: plan.features,
        })
        .select()
        .single();

      if (error) throw error;

      // Copy plan_modules
      const moduleIds = getModuleIdsForPlan(plan.id);
      if (moduleIds.length > 0) {
        await supabase.from("plan_modules").insert(
          moduleIds.map((moduleId) => ({
            plan_id: newPlan.id,
            module_id: moduleId,
          }))
        );
      }

      toast.success("Plano duplicado com sucesso!");
      fetchData();
    } catch (error) {
      console.error("Error duplicating plan:", error);
      toast.error("Erro ao duplicar plano");
    }
  };

  const handleTogglePlanActive = async (plan: Plan) => {
    try {
      const { error } = await supabase
        .from("plans")
        .update({ is_active: !plan.is_active })
        .eq("id", plan.id);

      if (error) throw error;
      toast.success(
        plan.is_active ? "Plano desativado" : "Plano ativado"
      );
      fetchData();
    } catch (error) {
      console.error("Error toggling plan:", error);
      toast.error("Erro ao alterar status do plano");
    }
  };

  const handleEditModule = (module: Module) => {
    setSelectedModule(module);
    setModuleDialogOpen(true);
  };

  const handleNewModule = () => {
    setSelectedModule(null);
    setModuleDialogOpen(true);
  };

  const handleToggleModuleActive = async (module: Module) => {
    try {
      const { error } = await supabase
        .from("modules")
        .update({ is_active: !module.is_active })
        .eq("id", module.id);

      if (error) throw error;
      toast.success(
        module.is_active ? "Módulo desativado" : "Módulo ativado"
      );
      fetchData();
    } catch (error) {
      console.error("Error toggling module:", error);
      toast.error("Erro ao alterar status do módulo");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans" className="gap-2">
            <Layers className="h-4 w-4" />
            Planos
          </TabsTrigger>
          <TabsTrigger value="modules" className="gap-2">
            <Package className="h-4 w-4" />
            Módulos
          </TabsTrigger>
        </TabsList>

        {/* Plans Tab */}
        <TabsContent value="plans" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Planos de Assinatura</CardTitle>
                <CardDescription>
                  Gerencie os planos disponíveis para os tenants
                </CardDescription>
              </div>
              <Button onClick={handleNewPlan}>
                <Plus className="h-4 w-4 mr-2" />
                Novo Plano
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plano</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Usuários</TableHead>
                    <TableHead>Módulos</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{plan.name}</span>
                          {plan.is_popular && (
                            <Star className="h-4 w-4 text-warning fill-warning" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">
                        {plan.description}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {formatCurrency(plan.price)}/mês
                      </TableCell>
                      <TableCell>{plan.max_users}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {getModulesForPlan(plan.id).map((module) => (
                            <Badge
                              key={module.id}
                              variant="secondary"
                              className="text-xs"
                            >
                              {module.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={plan.is_active ? "default" : "secondary"}
                        >
                          {plan.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleEditPlan(plan)}
                            >
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDuplicatePlan(plan)}
                            >
                              <Copy className="h-4 w-4 mr-2" />
                              Duplicar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleTogglePlanActive(plan)}
                            >
                              {plan.is_active ? (
                                <>
                                  <ToggleLeft className="h-4 w-4 mr-2" />
                                  Desativar
                                </>
                              ) : (
                                <>
                                  <ToggleRight className="h-4 w-4 mr-2" />
                                  Ativar
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Modules Tab */}
        <TabsContent value="modules" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Módulos do Sistema</CardTitle>
                <CardDescription>
                  Gerencie os módulos disponíveis para os planos
                </CardDescription>
              </div>
              <Button onClick={handleNewModule}>
                <Plus className="h-4 w-4 mr-2" />
                Novo Módulo
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Módulo</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {modules.map((module) => (
                    <TableRow key={module.id}>
                      <TableCell className="font-medium">
                        {module.name}
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-1 py-0.5 rounded">
                          {module.slug}
                        </code>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[250px] truncate">
                        {module.description}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(module.price || 0)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={module.is_active ? "default" : "secondary"}
                        >
                          {module.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleEditModule(module)}
                            >
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleModuleActive(module)}
                            >
                              {module.is_active ? (
                                <>
                                  <ToggleLeft className="h-4 w-4 mr-2" />
                                  Desativar
                                </>
                              ) : (
                                <>
                                  <ToggleRight className="h-4 w-4 mr-2" />
                                  Ativar
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Plan Dialog */}
      <PlanFormDialog
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        plan={selectedPlan}
        modules={modules}
        planModuleIds={
          selectedPlan ? getModuleIdsForPlan(selectedPlan.id) : []
        }
        onSuccess={fetchData}
      />

      {/* Module Dialog */}
      <ModuleFormDialog
        open={moduleDialogOpen}
        onOpenChange={setModuleDialogOpen}
        module={selectedModule}
        onSuccess={fetchData}
      />
    </div>
  );
}
