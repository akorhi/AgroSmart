import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, CheckCircle } from "lucide-react";

interface TwoFactorSetupProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export const TwoFactorSetup = ({ onComplete, onSkip }: TwoFactorSetupProps) => {
  return (
    <Card className="p-6 max-w-md mx-auto">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Security Upgrade</h2>
        <p className="text-muted-foreground">
          MFA can be added in the next phase. Your account is currently protected with JWT authentication and hashed passwords.
        </p>
      </div>

      <div className="flex gap-3">
        {onSkip && (
          <Button type="button" variant="outline" className="flex-1" onClick={onSkip}>
            Skip
          </Button>
        )}
        <Button type="button" className="flex-1" onClick={onComplete}>
          <CheckCircle className="mr-2 h-4 w-4" />
          Continue
        </Button>
      </div>
    </Card>
  );
};
