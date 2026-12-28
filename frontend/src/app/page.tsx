"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/context/auth-context";
import { API_URL } from "@/lib/api";

type Category = {
  id: number;
  name: string;
  type: string;
  user_id: number;
};

type Transaction = {
  id: number;
  category_id: number;
  amount: number;
  description: string;
  date: string;
  user_id: number;
};

const pieColors = ["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#a78bfa"];
const currency = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export default function Home() {
  const router = useRouter();
  const { user, loading, logout, token } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<number | null>(null);
  const [draft, setDraft] = useState({
    description: "",
    amount: "",
    categoryId: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [savingTransaction, setSavingTransaction] = useState(false);

  const resetDraft = () => {
    setDraft({
      description: "",
      amount: "",
      categoryId: "",
      date: new Date().toISOString().slice(0, 10),
    });
    setEditingTransactionId(null);
  };

  const loadDashboardData = async () => {
    if (!token) return;

    try {
      setLoadingData(true);
      const [categoriesResponse, transactionsResponse] = await Promise.all([
        fetch(`${API_URL}/api/categories`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/transactions`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!categoriesResponse.ok || !transactionsResponse.ok) {
        throw new Error("No se pudieron cargar los datos del dashboard");
      }

      setCategories(await categoriesResponse.json());
      setTransactions(await transactionsResponse.json());
    } catch (error) {
      console.error(error);
      setCategories([]);
      setTransactions([]);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && token) {
      loadDashboardData();
    }
  }, [loading, user, token]);

  const overview = useMemo(() => {
    const income = transactions
      .filter((transaction) => transaction.amount > 0)
      .reduce((total, transaction) => total + transaction.amount, 0);

    const expense = Math.abs(
      transactions
        .filter((transaction) => transaction.amount < 0)
        .reduce((total, transaction) => total + transaction.amount, 0)
    );

    return [
      { label: "Ingresos", value: income, color: "#34d399" },
      { label: "Gastos", value: expense, color: "#f87171" },
      { label: "Ahorro", value: income - expense, color: "#60a5fa" },
    ];
  }, [transactions]);

  const monthlyData = useMemo(() => {
    const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const currentDate = new Date();

    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - (5 - index), 1);
      const label = monthNames[date.getMonth()];

      const income = transactions
        .filter((transaction) => {
          const transactionDate = new Date(transaction.date);
          return (
            transaction.amount > 0 &&
            transactionDate.getMonth() === date.getMonth() &&
            transactionDate.getFullYear() === date.getFullYear()
          );
        })
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      const expense = Math.abs(
        transactions
          .filter((transaction) => {
            const transactionDate = new Date(transaction.date);
            return (
              transaction.amount < 0 &&
              transactionDate.getMonth() === date.getMonth() &&
              transactionDate.getFullYear() === date.getFullYear()
            );
          })
          .reduce((sum, transaction) => sum + transaction.amount, 0)
      );

      return { month: label, income, expense };
    });
  }, [transactions]);

  const categoryData = useMemo(() => {
    return categories
      .filter((category) => category.type === "expense")
      .map((category) => ({
        name: category.name,
        value: Math.abs(
          transactions
            .filter((transaction) => transaction.category_id === category.id && transaction.amount < 0)
            .reduce((sum, transaction) => sum + transaction.amount, 0)
        ),
      }))
      .filter((item) => item.value > 0);
  }, [categories, transactions]);

  const latestTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [transactions]
  );

  const handleCreateTransaction = async () => {
    if (!token || !draft.categoryId || !draft.amount || !draft.description.trim()) {
      return;
    }

    const selectedCategory = categories.find((category) => category.id === Number(draft.categoryId));
    if (!selectedCategory) {
      return;
    }

    const rawAmount = Number(draft.amount);
    const signedAmount = selectedCategory.type === "income" ? Math.abs(rawAmount) : -Math.abs(rawAmount);

    try {
      setSavingTransaction(true);
      const method = editingTransactionId !== null ? "PUT" : "POST";
      const url = editingTransactionId !== null
        ? `${API_URL}/api/transactions/${editingTransactionId}`
        : `${API_URL}/api/transactions`;

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category_id: Number(draft.categoryId),
          amount: signedAmount,
          description: draft.description.trim(),
          date: new Date(`${draft.date}T12:00:00`).toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("No se pudo guardar la transacción");
      }

      resetDraft();
      setIsComposerOpen(false);
      await loadDashboardData();
    } catch (error) {
      console.error(error);
    } finally {
      setSavingTransaction(false);
    }
  };

  const openCreateComposer = () => {
    resetDraft();
    setIsComposerOpen(true);
  };

  const openEditComposer = (transaction: Transaction) => {
    const selectedCategory = categories.find((category) => category.id === transaction.category_id);
    setEditingTransactionId(transaction.id);
    setDraft({
      description: transaction.description,
      amount: String(Math.abs(transaction.amount)),
      categoryId: String(transaction.category_id),
      date: new Date(transaction.date).toISOString().slice(0, 10),
    });
    setIsComposerOpen(true);

    if (!selectedCategory) {
      return;
    }
  };

  const handleDeleteTransaction = async (transactionId: number) => {
    if (!token || !window.confirm("¿Quieres eliminar esta transacción?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/transactions/${transactionId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("No se pudo eliminar la transacción");
      }

      await loadDashboardData();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">Cargando...</div>;
  }

  return (
    <main className="min-h-screen px-6 py-10 md:px-10">
      <div className="mx-auto max-w-7xl">
        {isComposerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
            <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl shadow-slate-950/50">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-xl font-semibold">{editingTransactionId !== null ? "Editar transacción" : "Nueva transacción"}</h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsComposerOpen(false);
                    resetDraft();
                  }}
                  className="text-sm text-slate-400 hover:text-slate-200"
                >
                  Cerrar
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">Descripción</label>
                  <input
                    value={draft.description}
                    onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-500"
                    placeholder="Ej. Mercado, salario, alquiler"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">Categoría</label>
                    <select
                      value={draft.categoryId}
                      onChange={(event) => setDraft((current) => ({ ...current, categoryId: event.target.value }))}
                      disabled={categories.length === 0}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">
                        {categories.length === 0 ? "No hay categorías disponibles" : "Selecciona"}
                      </option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">Monto</label>
                    <input
                      type="number"
                      step="0.01"
                      value={draft.amount}
                      onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">Fecha</label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsComposerOpen(false);
                      resetDraft();
                    }}
                    className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateTransaction}
                    disabled={savingTransaction || categories.length === 0}
                    className="rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {savingTransaction ? "Guardando..." : editingTransactionId !== null ? "Actualizar" : "Guardar"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <header className="mb-10 flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">FinTrack</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Dashboard financiero</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200">
              {user.email}
            </div>
            <button
              onClick={logout}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500"
            >
              Cerrar sesión
            </button>
            <button
              type="button"
              onClick={openCreateComposer}
              className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              + Nueva transacción
            </button>
          </div>
        </header>

        {loadingData ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-slate-300">Cargando movimientos…</div>
        ) : (
          <>
            <section className="grid gap-4 md:grid-cols-3">
              {overview.map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-slate-950/20">
                  <p className="text-sm text-slate-400">{item.label}</p>
                  <div className="mt-4 flex items-end justify-between">
                    <span className="text-3xl font-bold" style={{ color: item.color }}>
                      {currency.format(item.value)}
                    </span>
                    <span className="rounded-full bg-slate-800 px-2 py-1 text-xs font-medium text-slate-300">
                      +12.4%
                    </span>
                  </div>
                </div>
              ))}
            </section>

            <section className="mt-8 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Ingresos vs gastos</h2>
                  <span className="text-sm text-slate-400">Últimos 6 meses</span>
                </div>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="month" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip
                        formatter={(value: number | string | readonly (number | string)[] | undefined) => {
                          const numericValue = Array.isArray(value)
                            ? Number(value[0] ?? 0)
                            : Number(value ?? 0);

                          return [currency.format(numericValue), ""];
                        }}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="income" fill="#34d399" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" fill="#f87171" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <h2 className="mb-5 text-lg font-semibold">Gastos por categoría</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                        {categoryData.map((entry, index) => (
                          <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number | string | readonly (number | string)[] | undefined) => {
                          const numericValue = Array.isArray(value)
                            ? Number(value[0] ?? 0)
                            : Number(value ?? 0);

                          return [currency.format(numericValue), ""];
                        }}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-slate-300">
                  {categoryData.map((item, index) => (
                    <li key={item.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: pieColors[index % pieColors.length] }} />
                        {item.name}
                      </span>
                      <span>{currency.format(item.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Últimas transacciones</h2>
                <a href="#" className="text-sm text-cyan-400">Ver todo</a>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-800">
                <table className="min-w-full text-left text-sm text-slate-200">
                  <thead className="bg-slate-800/80 text-slate-300">
                    <tr>
                      <th className="px-4 py-3">Descripción</th>
                      <th className="px-4 py-3">Categoría</th>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3 text-right">Monto</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestTransactions.map((transaction) => {
                      const categoryName = categories.find((category) => category.id === transaction.category_id)?.name ?? "Sin categoría";
                      const signedAmount = transaction.amount > 0 ? `+${currency.format(transaction.amount)}` : `-${currency.format(Math.abs(transaction.amount))}`;

                      return (
                        <tr key={transaction.id} className="border-t border-slate-800 bg-slate-900/50">
                          <td className="px-4 py-3">{transaction.description}</td>
                          <td className="px-4 py-3">{categoryName}</td>
                          <td className="px-4 py-3">{new Date(transaction.date).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}</td>
                          <td className={`px-4 py-3 text-right font-semibold ${transaction.amount < 0 ? "text-red-400" : "text-emerald-400"}`}>
                            {signedAmount}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditComposer(transaction)}
                                className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500 hover:text-cyan-300"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTransaction(transaction.id)}
                                className="rounded-lg border border-red-500/60 px-2.5 py-1.5 text-xs text-red-300 transition hover:bg-red-500/10"
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
