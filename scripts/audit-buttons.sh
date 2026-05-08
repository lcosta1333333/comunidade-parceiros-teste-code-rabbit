#!/bin/bash
# Script de auditoria de botões e cores (v2 - Ignora opacidade)
# Regra: bg-primary (preenchido) deve sempre estar acompanhado de text-white (ou similar claro)
# Proibido: bg-primary (sem opacidade) com text-foreground, text-black, text-grey-700

echo "🔍 Iniciando auditoria de cores de botões..."

ERRORS=0

# 1. Procurar por bg-primary (exato, sem opacidade) com cores escuras
# Usamos o padrão 'bg-primary ' ou 'bg-primary"' para garantir que não tem /
CONFLITOS=$(grep -rnE "bg-primary($|[ \"'\/])" src | grep -v "bg-primary/" | grep -E "text-foreground|text-black|text-grey-700|text-grey-600")

if [ -n "$CONFLITOS" ]; then
  echo "❌ ERRO: Encontrados conflitos de bg-primary (preenchido) com texto escuro:"
  echo "$CONFLITOS"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Nenhum conflito de bg-primary preenchido com texto escuro encontrado."
fi

# 2. Verificar se o componente Button base está correto
BUTTON_BASE="src/components/ui/button.tsx"
if grep -q "default: \"bg-primary text-white" "$BUTTON_BASE"; then
  echo "✅ Componente Button base está com text-white na variante default."
else
  echo "❌ ERRO: Componente Button base NÃO está com text-white na variante default."
  ERRORS=$((ERRORS + 1))
fi

if [ $ERRORS -eq 0 ]; then
  echo "🎉 Auditoria concluída com sucesso! Todos os botões seguem o padrão."
  exit 0
else
  echo "🚨 Auditoria falhou com $ERRORS erro(s)."
  exit 1
fi
