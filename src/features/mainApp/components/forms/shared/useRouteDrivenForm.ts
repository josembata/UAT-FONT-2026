import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export function useRouteDrivenForm() {
  const [searchParams, setSearchParams] = useSearchParams();
  const createMode = searchParams.get("form") === "new";
  const editId = searchParams.get("edit");
  const isOpen = createMode || Boolean(editId);

  useEffect(() => {
    document.body.classList.toggle("inv-route-form-mode", isOpen);
    return () => {
      document.body.classList.remove("inv-route-form-mode");
    };
  }, [isOpen]);

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next);
  };

  const openCreate = () => {
    updateParams((next) => {
      next.set("form", "new");
      next.delete("edit");
    });
  };

  const openEdit = (id: number | string) => {
    updateParams((next) => {
      next.set("edit", String(id));
      next.delete("form");
    });
  };

  const close = () => {
    updateParams((next) => {
      next.delete("form");
      next.delete("edit");
    });
  };

  return {
    isOpen,
    isCreateMode: createMode,
    editId,
    openCreate,
    openEdit,
    close,
    setOpen: (nextOpen: boolean) => {
      if (nextOpen) {
        openCreate();
        return;
      }
      close();
    },
  };
}
