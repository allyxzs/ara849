.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara849 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara849 demo

grafico:
	./bin/ara849 grafico assets/grafico.svg

serve:
	./bin/ara849 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara849 grafico /tmp/ara849-grafico-check.svg
	diff assets/grafico.svg /tmp/ara849-grafico-check.svg
	./bin/ara849 demo > /dev/null
	./bin/ara849 colorizar exemplo/foto-demo.json > /dev/null

clean:
	rm -rf node_modules dist
