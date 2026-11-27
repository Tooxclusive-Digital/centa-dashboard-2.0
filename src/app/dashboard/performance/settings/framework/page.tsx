"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import RoleList from "../framework/_components/RoleList";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import Loading from "@/shared/ui/loading";
import { JobRole } from "@/types/job-roles.type";
import RoleCompetencyModal from "./_components/RoleCompetencyModal";
import { Expectation } from "@/types/performance/framework.type";
import ExpectationsList from "./_components/ExpectationsList";
import CompetencyModal from "../competency/_components/CompetencyModal";
import { Button } from "@/shared/ui/button";
import { PlusIcon } from "@/shared/ui/icons";

interface FrameworkSettings {
  roles: JobRole[];
  expectationsByRole: Record<string, Expectation[]>;
}

export default function PerformanceFramework() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [activeRoleId, setActiveRoleId] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [competencyOpen, setCompetencyOpen] = useState(false);

  const {
    data: framework,
    isLoading,
    isError,
  } = useQuery<FrameworkSettings>({
    queryKey: ["framework-settings"],
    queryFn: async () => {
      const res = await axios.get("/api/performance-seed/framework");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });

  useEffect(() => {
    if (framework?.roles?.length && !activeRoleId) {
      setActiveRoleId(framework.roles[0].id);
    }
  }, [framework, activeRoleId]);

  if (isLoading) return <Loading />;
  if (isError || !framework) return <p>Error loading framework settings.</p>;

  const activeRole = framework.roles.find((r) => r.id === activeRoleId);
  const expectations = framework.expectationsByRole[activeRoleId] || [];

  return (
    <section>
      <PageHeader title="Performance Framework">
        <Button variant="outline" onClick={() => setCompetencyOpen(true)}>
          <PlusIcon />
          Add competency
        </Button>
        <Button onClick={() => setIsModalOpen(true)} disabled={!activeRoleId}>
          <PlusIcon />
          Add expectation
        </Button>
      </PageHeader>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <RoleList
          roles={framework.roles}
          activeRoleId={activeRoleId}
          onSelect={(id) => setActiveRoleId(id)}
        />

        {/* Expectations Viewer */}
        <ExpectationsList
          roleTitle={activeRole?.title || "Select a role"}
          roleId={activeRoleId}
          expectations={expectations}
        />
      </div>

      <CompetencyModal open={competencyOpen} setOpen={setCompetencyOpen} />
      <RoleCompetencyModal
        open={isModalOpen}
        setOpen={setIsModalOpen}
        roleId={activeRoleId}
      />
    </section>
  );
}
