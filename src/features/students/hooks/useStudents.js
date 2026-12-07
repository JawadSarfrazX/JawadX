import { useCallback, useEffect, useState } from "react";
import { getStudents, addStudent, updateStudent, deleteStudent } from "../services/students.service";

export default function useStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setStudents(await getStudents());
    } catch (err) {
      setError(err.message || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const create = useCallback(async (payload) => {
    const s = await addStudent(payload);
    setStudents((prev) => [s, ...prev]);
    return s;
  }, []);

  const update = useCallback(async (dbId, payload) => {
    const s = await updateStudent(dbId, payload);
    setStudents((prev) => prev.map((item) => (item.dbId === dbId ? s : item)));
    return s;
  }, []);

  const remove = useCallback(async (dbId) => {
    await deleteStudent(dbId);
    setStudents((prev) => prev.filter((item) => item.dbId !== dbId));
  }, []);

  return { students, loading, error, reload, create, update, remove };
}
