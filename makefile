.DEFAULT_GOAL := tcompile

install:
	bun install

tcompile:
	$(MAKE) -C timbear-contract/src tcompile

compile:
	$(MAKE) -C timbear-contract/src compile

test:
	$(MAKE) -C timbear-contract/src/test test

.PHONY: install tcompile compile test
