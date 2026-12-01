import { useLocation } from 'react-router-dom';

// Endereço que não existe no app. Usa só as cores do design system, nos temas claro e escuro.
export default function PageNotFound() {
    const pagina = useLocation().pathname.substring(1);

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
            <div className="max-w-md w-full text-center space-y-6">
                <div className="space-y-2">
                    <p className="text-7xl font-light text-muted-foreground">404</p>
                    <div className="h-0.5 w-16 bg-border mx-auto"></div>
                </div>
                <div className="space-y-3">
                    <h1 className="text-2xl font-medium text-foreground">Página não encontrada</h1>
                    <p className="text-muted-foreground leading-relaxed">
                        O endereço <span className="font-medium text-foreground">&quot;{pagina}&quot;</span> não existe no PMO Connect.
                    </p>
                </div>
                <div className="pt-6">
                    <a
                        href="/"
                        className="inline-flex items-center px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-lg hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                        Voltar para o início
                    </a>
                </div>
            </div>
        </div>
    );
}
